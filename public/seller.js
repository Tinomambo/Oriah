let verifiedPin = '';
let supabaseBrowserClient = null;

async function initSupabaseClient() {
  try {
    const res = await fetch('/api/config');
    const cfg = await res.json();
    if (cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase) {
      supabaseBrowserClient = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
    }
  } catch (err) {
    console.warn('Unable to load Supabase config');
  }
}

async function fetchSellerOrders() {
  const container = document.getElementById('ordersList');
  container.innerHTML = '<p style="color: var(--text-muted);">Loading orders...</p>';

  try {
    const res = await fetch('/api/seller/orders', {
      headers: { 'x-seller-pin': verifiedPin }
    });
    const data = await res.json();

    if (!res.ok) {
      container.innerHTML = `<p style="color: #9e2a2b;">${data.error || 'Could not load orders.'}</p>`;
      return;
    }

    if (!Array.isArray(data) || data.length === 0) {
      container.innerHTML = '<p style="color: var(--text-muted);">No orders placed yet.</p>';
      return;
    }

    container.innerHTML = data.map((order) => `
      <div style="padding: 14px; border: 1px solid var(--border-gold); border-radius: 10px; background: var(--bg-champagne);">
        <div style="display: flex; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
          <strong>Ref #${order.reference_no || order.id} — ${order.customer_name}</strong>
          <strong style="color: var(--gold-dark);">$${Number(order.grand_total).toFixed(2)}</strong>
        </div>
        <div style="font-size: 0.88rem; color: var(--text-muted); margin-bottom: 6px;">WhatsApp: ${order.customer_whatsapp}</div>
        <div style="font-size: 0.9rem; white-space: pre-line; margin-bottom: 6px;">${order.items_summary}</div>
        ${order.catalogue_link ? `<div style="font-size: 0.85rem; word-break: break-all; margin-bottom: 6px;"><strong>Links:</strong><br/>${order.catalogue_link.replace(/\n/g, '<br/>')}</div>` : ''}
        <div style="font-size: 0.85rem;">
          <strong>Delivery:</strong> ${order.delivery_confirmed ? `${order.bus_operator} (Waybill: ${order.waybill_number})` : 'Pending confirmation'}
        </div>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = '<p style="color: #9e2a2b;">Network error loading orders.</p>';
  }
}

async function handlePinSubmit(e) {
  e.preventDefault();
  const pinInput = document.getElementById('gatePinInput').value.trim();
  const errorEl = document.getElementById('pinError');
  errorEl.textContent = '';

  const res = await fetch('/api/seller/orders', {
    headers: { 'x-seller-pin': pinInput }
  });

  if (!res.ok) {
    errorEl.textContent = 'Incorrect Seller PIN.';
    return;
  }

  verifiedPin = pinInput;
  document.getElementById('pinGate').classList.add('hidden');
  document.getElementById('sellerWorkspace').classList.remove('hidden');
  await fetchSellerOrders();
}

async function handleSellerUpload(e) {
  e.preventDefault();
  const statusEl = document.getElementById('sellerStatus');
  const btn = document.getElementById('publishItemBtn');

  const title = document.getElementById('itemTitle').value.trim();
  const market_location = document.getElementById('marketLocation').value.trim();
  const price_usd = parseFloat(document.getElementById('itemPrice').value);
  const file = document.getElementById('itemImageFile').files[0];

  if (!file) {
    statusEl.textContent = 'Please select an image file.';
    return;
  }
  if (!supabaseBrowserClient) {
    statusEl.textContent = 'Supabase storage is not configured.';
    return;
  }

  btn.disabled = true;
  statusEl.textContent = 'Uploading photo...';

  try {
    const fileExt = file.name.split('.').pop();
    const filePath = `items/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

    const { error: uploadError } = await supabaseBrowserClient
      .storage
      .from('product-images')
      .upload(filePath, file);

    if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

    const { data: publicUrlData } = supabaseBrowserClient
      .storage
      .from('product-images')
      .getPublicUrl(filePath);

    statusEl.textContent = 'Saving product...';

    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pin: verifiedPin,
        title,
        market_location,
        price_usd,
        image_url: publicUrlData.publicUrl
      })
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Failed to publish product.');

    statusEl.textContent = 'Published live to customer storefront!';
    document.getElementById('sellerForm').reset();
  } catch (err) {
    statusEl.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

initSupabaseClient();
document.getElementById('pinForm').addEventListener('submit', handlePinSubmit);
document.getElementById('sellerForm').addEventListener('submit', handleSellerUpload);
document.getElementById('refreshOrdersBtn').addEventListener('click', fetchSellerOrders);