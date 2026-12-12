require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
  console.warn('Warning: SUPABASE_URL or SUPABASE_ANON_KEY is not set.');
}

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

const DEFAULT_ZAR_RATE = parseFloat(process.env.ZAR_PER_USD) || 17.4839;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Health check endpoint for Render
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'oriah' });
});

// Expose public non-secret config needed by frontend
app.get('/api/config', (req, res) => {
  res.json({
    whatsappNumber: process.env.WHATSAPP_NUMBER || '27710000000',
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || '',
    zarPerUsd: DEFAULT_ZAR_RATE
  });
});

// Dedicated Seller Dashboard page (not linked on customer storefront)
app.get('/seller', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'seller.html'));
});

// Seller Dashboard: Fetch all orders (protected by SELLER_PIN)
app.get('/api/seller/orders', async (req, res) => {
  const pin = String(req.headers['x-seller-pin'] || '');
  if (!pin || pin !== process.env.SELLER_PIN) {
    return res.status(401).json({ error: 'Invalid Seller PIN' });
  }

  const { data, error } = await supabase
    .from('shopper_orders')
    .select('*')
    .order('reference_no', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// 1. Fetch all informal shop items
app.get('/api/products', async (req, res) => {
  const { data, error } = await supabase
    .from('informal_products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// 2. Add a new informal shop item (PIN protected)
app.post('/api/products', async (req, res) => {
  const { pin, title, market_location, price_usd, image_url } = req.body;

  if (!pin || pin !== process.env.SELLER_PIN) {
    return res.status(401).json({ error: 'Invalid Seller PIN' });
  }

  const parsedPrice = parseFloat(price_usd);
  if (!title || !market_location || !image_url || Number.isNaN(parsedPrice) || parsedPrice < 0) {
    return res.status(400).json({ error: 'Please provide title, market location, valid price, and image URL.' });
  }

  const { data, error } = await supabase
    .from('informal_products')
    .insert([{
      title: title.trim(),
      market_location: market_location.trim(),
      price_usd: parsedPrice,
      image_url: image_url.trim()
    }])
    .select();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data[0]);
});
// Delete an informal shop item when out of stock (PIN protected)
app.delete('/api/products/:id', async (req, res) => {
  const pin = String(req.headers['x-seller-pin'] || '');
  if (!pin || pin !== process.env.SELLER_PIN) {
    return res.status(401).json({ error: 'Invalid Seller PIN' });
  }

  const { id } = req.params;
  if (!id) {
    return res.status(400).json({ error: 'Product ID is required.' });
  }

  // Fetch item first so we can also remove its image from Supabase Storage
  const { data: existing } = await supabase
    .from('informal_products')
    .select('image_url')
    .eq('id', id)
    .single();

  const { error } = await supabase
    .from('informal_products')
    .delete()
    .eq('id', id);

  if (error) return res.status(500).json({ error: error.message });

  // Clean up image file from product-images bucket if present
  if (existing && existing.image_url && existing.image_url.includes('/product-images/')) {
    const storagePath = existing.image_url.split('/product-images/')[1];
    if (storagePath) {
      await supabase.storage.from('product-images').remove([decodeURIComponent(storagePath)]);
    }
  }

  res.json({ deleted: true, id });
});
// 3. Submit customer order in USD or ZAR with automated ORIAH fee calculation
// Shopping fee: 10% of goods total or minimum $10.00
// Bus delivery fee: $15.00 for small-to-medium packages
app.post('/api/orders', async (req, res) => {
  const { customer_name, customer_whatsapp, items_summary, catalogue_link, goods_total, currency } = req.body;
  const chosenCurrency = currency === 'ZAR' ? 'ZAR' : 'USD';
  const rate = DEFAULT_ZAR_RATE;
  const rawAmount = parseFloat(goods_total);

  if (!customer_name || !customer_whatsapp || !items_summary || Number.isNaN(rawAmount) || rawAmount <= 0) {
    return res.status(400).json({ error: 'Customer name, WhatsApp number, items summary, and positive goods total are required.' });
  }

  const goodsUsd = chosenCurrency === 'ZAR' ? rawAmount / rate : rawAmount;
  const shoppingFeeUsd = Math.max(10, goodsUsd * 0.10);
  const busFeeUsd = 15.00;
  const grandTotalUsd = goodsUsd + shoppingFeeUsd + busFeeUsd;

  const multiplier = chosenCurrency === 'ZAR' ? rate : 1;
  const goods_display = Number((goodsUsd * multiplier).toFixed(2));
  const shopping_fee = Number((shoppingFeeUsd * multiplier).toFixed(2));
  const bus_fee = Number((busFeeUsd * multiplier).toFixed(2));
  const grand_total = Number((grandTotalUsd * multiplier).toFixed(2));

  const { data, error } = await supabase
    .from('shopper_orders')
    .insert([{
      customer_name: customer_name.trim(),
      customer_whatsapp: customer_whatsapp.trim(),
      items_summary: items_summary.trim(),
      catalogue_link: catalogue_link ? catalogue_link.trim() : null,
      goods_total: goods_display,
      shopping_fee,
      bus_fee,
      grand_total
    }])
    .select();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({
    ...data[0],
    currency: chosenCurrency,
    zar_per_usd: rate,
    goods_total_usd: Number(goodsUsd.toFixed(2)),
    shopping_fee_usd: Number(shoppingFeeUsd.toFixed(2)),
    bus_fee_usd: Number(busFeeUsd.toFixed(2)),
    grand_total_usd: Number(grandTotalUsd.toFixed(2)),
    grand_total_zar: Number((grandTotalUsd * rate).toFixed(2))
  });
});

// 4. Confirm Bus Delivery by Short Reference Number (or UUID fallback)
app.patch('/api/orders/:id/confirm-delivery', async (req, res) => {
  const { bus_operator, waybill_number } = req.body;
  const rawRef = String(req.params.id || '').trim();

  if (!bus_operator || !waybill_number) {
    return res.status(400).json({ error: 'Bus operator and waybill/receipt number are required.' });
  }

  const isNumericRef = /^\d+$/.test(rawRef);
  const query = supabase
    .from('shopper_orders')
    .update({
      bus_operator: bus_operator.trim(),
      waybill_number: waybill_number.trim(),
      delivery_confirmed: true
    });

  const { data, error } = isNumericRef
    ? await query.eq('reference_no', Number(rawRef)).select()
    : await query.eq('id', rawRef).select();

  if (error) return res.status(500).json({ error: error.message });
  if (!data || data.length === 0) return res.status(404).json({ error: 'Order reference not found.' });
  res.json(data[0]);
});

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`ORIAH server listening on ${HOST}:${PORT}`);
});
