let appConfig = {
  whatsappNumber: '27710000000',
  supabaseUrl: '',
  supabaseAnonKey: ''
};
let supabaseBrowserClient = null;

const CAPE_TOWN_STORES = [
 {
    name: 'Woolworths SA',
    category: 'Fashion, Beauty & Pantry',
    location: 'V&A Waterfront / Canal Walk',
    url: 'https://www.woolworths.co.za'
  },
  {
    name: 'Zara South Africa',
    category: 'Contemporary Apparel',
    location: 'V&A Waterfront / Cavendish Square',
    url: 'https://www.zara.com/za/'
  },
  {
    name: 'H&M South Africa',
    category: 'Trendy Apparel & Basics',
    location: 'V&A Waterfront / Canal Walk / Cavendish',
    url: 'https://www.hm.com/za/'
  },
  {
    name: 'LEGiT',
    category: 'Women’s Fashion, Shoes & Accessories',
    location: 'Canal Walk / Cape Town CBD / Vangate',
    url: 'https://www.legit.co.za/'
  },
  {
    name: 'Cotton On South Africa',
    category: 'Casual Wear, Denim & Lifestyle',
    location: 'V&A Waterfront / Canal Walk',
    url: 'https://cottonon.com/ZA/'
  },
  {
    name: 'Ackermans',
    category: 'Value Fashion, Kids & Homeware',
    location: 'Cape Town CBD / Canal Walk / Cape Gate',
    url: 'https://www.ackermans.co.za/'
  },
  {
    name: 'Bash (Foschini / Markham / Sportscene)',
    category: 'Streetwear, Sneakers & Lifestyle',
    location: 'Canal Walk / Tyger Valley',
    url: 'https://bash.com'
  },
  {
    name: 'Truworths',
    category: 'Tailored & Smart Casual Wear',
    location: 'Cape Town CBD / Cavendish',
    url: 'https://www.truworths.co.za'
  },
  {
    name: 'Clicks South Africa',
    category: 'Skincare, Cosmetics & Wellness',
    location: 'Multiple Cape Town Branches',
    url: 'https://clicks.co.za'
  },
  {
    name: 'Dis-Chem Pharmacies',
    category: 'Health, Supplements & Fragrances',
    location: 'Canal Walk / Claremont',
    url: 'https://www.dischem.co.za'
  },
  {
    name: 'Superbalist',
    category: 'Online Fashion & Footwear',
    location: 'Cape Town Warehouse Dispatch',
    url: 'https://superbalist.com'
  },
  {
    name: 'Mr Price / MRP Home',
    category: 'Everyday Fashion & Homeware',
    location: 'Golden Acre / Canal Walk',
    url: 'https://www.mrp.com'
  }
];

function buildWhatsAppUrl(message) {
  const cleanPhone = String(appConfig.whatsappNumber || '').replace(/[^\d]/g, '');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

function updateWhatsAppLinks() {
  const defaultMsg = 'Hi ORIAH! I would like to enquire about personal shopping from Cape Town.';
  const payMsg = 'Hi ORIAH! Please share your payment details (EcoCash / EFT / Remittance) for my Cape Town personal shopping order.';

  document.getElementById('navWhatsappBtn').href = buildWhatsAppUrl(defaultMsg);
  document.getElementById('floatingWaBtn').href = buildWhatsAppUrl(defaultMsg);
  document.getElementById('paymentWhatsappBtn').href = buildWhatsAppUrl(payMsg);
}

// Multiple Cart Links Helpers
function addCartLinkField(prefillUrl = '') {
  const container = document.getElementById('cartLinksContainer');
  const row = document.createElement('div');
  row.style.display = 'flex';
  row.style.gap = '8px';

  const input = document.createElement('input');
  input.type = 'url';
  input.className = 'cart-link-input';
  input.placeholder = 'https://www.zara.com/za/...';
  input.value = prefillUrl;

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'btn-outline';
  removeBtn.style.padding = '8px 12px';
  removeBtn.textContent = '✕';
  removeBtn.title = 'Remove link';
  removeBtn.addEventListener('click', () => row.remove());

  row.appendChild(input);
  row.appendChild(removeBtn);
  container.appendChild(row);
  return input;
}

function getCartLinks() {
  return Array.from(document.querySelectorAll('.cart-link-input'))
    .map((el) => el.value.trim())
    .filter(Boolean);
}

// 1. Fee Calculator: 10% or $10 min shopping fee + $15 bus delivery fee
function calculateFees(goodsAmount) {
  const goods = Number(goodsAmount) || 0;
  if (goods <= 0) {
    return { goods: 0, shoppingFee: 0, busFee: 0, total: 0 };
  }
  const shoppingFee = Math.max(10, goods * 0.10);
  const busFee = 15.00;
  const total = goods + shoppingFee + busFee;
  return { goods, shoppingFee, busFee, total };
}

function refreshFeeDisplay() {
  const goodsInput = parseFloat(document.getElementById('goodsTotal').value);
  const { goods, shoppingFee, busFee, total } = calculateFees(goodsInput);

  document.getElementById('displayGoods').textContent = `$${goods.toFixed(2)}`;
  document.getElementById('displayShoppingFee').textContent = `$${shoppingFee.toFixed(2)}`;
  document.getElementById('displayBusFee').textContent = `$${busFee.toFixed(2)}`;
  document.getElementById('displayGrandTotal').textContent = `$${total.toFixed(2)}`;
}

// 2. Render Cape Town Retail Stores
function renderCapeTownStores() {
  const grid = document.getElementById('storesGrid');
  grid.innerHTML = CAPE_TOWN_STORES.map((store) => `
    <div class="card">
      <div>
        <span class="store-tag">${store.category}</span>
        <h3>${store.name}</h3>
        <p>${store.location}</p>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <a href="${store.url}" target="_blank" rel="noopener" class="btn-outline">Browse Catalogue</a>
        <button type="button" class="btn-gold" onclick="selectStoreForOrder('${store.name}', '${store.url}')">+ Add Store</button>
      </div>
    </div>
  `).join('');
}

window.selectStoreForOrder = function (storeName, storeUrl) {
  const inputs = Array.from(document.querySelectorAll('.cart-link-input'));
  const existingUrls = inputs.map((i) => i.value.trim());

  if (!existingUrls.includes(storeUrl)) {
    const emptyInput = inputs.find((i) => !i.value.trim());
    if (emptyInput) {
      emptyInput.value = storeUrl;
    } else {
      addCartLinkField(storeUrl);
    }
  }

  const itemsBox = document.getElementById('itemsSummary');
  itemsBox.value = itemsBox.value
    ? `${itemsBox.value}\n- [${storeName}] `
    : `- [${storeName}] `;
  document.getElementById('order').scrollIntoView({ behavior: 'smooth' });
  itemsBox.focus();
};

// 3. Load & Render Informal Market Finds from Backend/Supabase
async function loadInformalProducts() {
  const grid = document.getElementById('informalGrid');
  try {
    const res = await fetch('/api/products');
    const products = await res.json();

    if (!Array.isArray(products) || products.length === 0) {
      grid.innerHTML = `
        <div class="card" style="grid-column: 1 / -1; text-align: center;">
          <p style="margin-bottom: 0;">No informal market items posted yet. Click <strong>+ Seller Upload</strong> in the top bar to add your first item!</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = products.map((item) => `
      <div class="card product-card">
        <img src="${item.image_url}" alt="${item.title}" class="product-img" loading="lazy" />
        <div class="product-body">
          <span class="store-tag">${item.market_location}</span>
          <h3>${item.title}</h3>
          <div class="product-price">$${Number(item.price_usd).toFixed(2)} USD</div>
          <button type="button" class="btn-gold" onclick="addInformalItemToOrder('${item.title.replace(/'/g, "\\'")}', ${Number(item.price_usd)})">
            Order This Item
          </button>
        </div>
      </div>
    `).join('');
  } catch (err) {
    grid.innerHTML = `<p style="color: #9e2a2b;">Unable to load informal market items right now.</p>`;
  }
}

window.addInformalItemToOrder = function (title, price) {
  const itemsBox = document.getElementById('itemsSummary');
  const goodsInput = document.getElementById('goodsTotal');
  const currentTotal = parseFloat(goodsInput.value) || 0;

  itemsBox.value = itemsBox.value
    ? `${itemsBox.value}\n- [Informal Market] ${title} ($${price.toFixed(2)})`
    : `- [Informal Market] ${title} ($${price.toFixed(2)})`;

  goodsInput.value = (currentTotal + price).toFixed(2);
  refreshFeeDisplay();
  document.getElementById('order').scrollIntoView({ behavior: 'smooth' });
};

// 4. Handle Order Submission & Short Reference Number
async function handleOrderSubmit(e) {
  e.preventDefault();
  const receiptBox = document.getElementById('orderReceipt');
  receiptBox.classList.remove('hidden');
  receiptBox.textContent = 'Saving your ORIAH shopping order...';

  const links = getCartLinks();
  const payload = {
    customer_name: document.getElementById('customerName').value,
    customer_whatsapp: document.getElementById('customerWhatsapp').value,
    catalogue_link: links.join('\n'),
    items_summary: document.getElementById('itemsSummary').value,
    goods_total: parseFloat(document.getElementById('goodsTotal').value)
  };

  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (!res.ok) {
      receiptBox.textContent = `Error: ${data.error || 'Could not submit order.'}`;
      return;
    }

    const refNumber = data.reference_no || data.id;
    document.getElementById('orderIdInput').value = refNumber;

    const waSummary = [
      `Hello ORIAH! I have placed a personal shopping order:`,
      `• Order Ref #: ${refNumber}`,
      `• Name: ${data.customer_name}`,
      `• Items: ${data.items_summary}`,
      links.length > 0 ? `• Cart Links:\n  ${links.join('\n  ')}` : null,
      `• Goods Total: $${Number(data.goods_total).toFixed(2)}`,
      `• Shopping Fee (10% / $10 min): $${Number(data.shopping_fee).toFixed(2)}`,
      `• Bus Delivery: $${Number(data.bus_fee).toFixed(2)}`,
      `• Grand Total: $${Number(data.grand_total).toFixed(2)}`
    ].filter(Boolean).join('\n');

    receiptBox.innerHTML = `
      <strong>Order Created!</strong><br/>
      <strong>Order Reference #:</strong> <code>${refNumber}</code> (Save this to confirm bus delivery)<br/>
      <strong>Grand Total:</strong> $${Number(data.grand_total).toFixed(2)} USD<br/><br/>
      <a href="${buildWhatsAppUrl(waSummary)}" target="_blank" rel="noopener" class="btn-whatsapp">Send Order & Proof of Payment on WhatsApp</a>
    `;
  } catch (err) {
    receiptBox.textContent = 'Network error submitting order. Please try again.';
  }
}

function sendQuickWhatsAppOrder() {
  const name = document.getElementById('customerName').value || 'Customer';
  const items = document.getElementById('itemsSummary').value || '(No items entered yet)';
  const links = getCartLinks();
  const { goods, shoppingFee, busFee, total } = calculateFees(document.getElementById('goodsTotal').value);

  const msg = [
    `Hi ORIAH! I'd like to share my Cape Town shopping list:`,
    `• Name: ${name}`,
    `• Items: ${items}`,
    links.length > 0 ? `• Cart Links:\n  ${links.join('\n  ')}` : null,
    `• Goods Total: $${goods.toFixed(2)}`,
    `• Shopping Fee: $${shoppingFee.toFixed(2)}`,
    `• Bus Delivery: $${busFee.toFixed(2)}`,
    `• Estimated Total: $${total.toFixed(2)}`
  ].filter(Boolean).join('\n');

  window.open(buildWhatsAppUrl(msg), '_blank', 'noopener');
}

// 5. Handle Bus Delivery Confirmation
async function handleDeliveryConfirm(e) {
  e.preventDefault();
  const orderId = document.getElementById('orderIdInput').value.trim();
  const bus_operator = document.getElementById('busOperator').value;
  const waybill_number = document.getElementById('waybillNumber').value.trim();
  const box = document.getElementById('deliveryReceipt');

  box.classList.remove('hidden');
  box.textContent = 'Confirming bus parcel details...';

  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/confirm-delivery`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bus_operator, waybill_number })
    });
    const data = await res.json();

    if (!res.ok) {
      box.textContent = `Error: ${data.error || 'Could not confirm delivery.'}`;
      return;
    }

    const refNumber = data.reference_no || data.id;
    const msg = `Hi ORIAH! Confirming bus delivery for Order #${refNumber} via ${data.bus_operator} (Waybill: ${data.waybill_number}).`;
    box.innerHTML = `
      <strong>Bus Delivery Confirmed!</strong><br/>
      Order <strong>#${refNumber}</strong> | Carrier: <strong>${data.bus_operator}</strong> | Waybill: <strong>${data.waybill_number}</strong><br/><br/>
      <a href="${buildWhatsAppUrl(msg)}" target="_blank" rel="noopener" class="btn-whatsapp">Notify ORIAH on WhatsApp</a>
    `;
  } catch (err) {
    box.textContent = 'Network error confirming delivery.';
  }
}

// 6. Seller Mode: Upload Informal Product Image to Supabase Storage & Save Record
async function handleSellerUpload(e) {
  e.preventDefault();
  const statusEl = document.getElementById('sellerStatus');
  const btn = document.getElementById('publishItemBtn');

  const pin = document.getElementById('sellerPin').value.trim();
  const title = document.getElementById('itemTitle').value.trim();
  const market_location = document.getElementById('marketLocation').value.trim();
  const price_usd = parseFloat(document.getElementById('itemPrice').value);
  const file = document.getElementById('itemImageFile').files[0];

  if (!file) {
    statusEl.textContent = 'Please select an image file.';
    return;
  }

  if (!supabaseBrowserClient) {
    statusEl.textContent = 'Supabase storage is not configured yet. Check your environment variables.';
    return;
  }

  btn.disabled = true;
  statusEl.textContent = 'Uploading photo to cloud storage...';

  try {
    const fileExt = file.name.split('.').pop();
    const filePath = `items/${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;

    const { error: uploadError } = await supabaseBrowserClient
      .storage
      .from('product-images')
      .upload(filePath, file);

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    const { data: publicUrlData } = supabaseBrowserClient
      .storage
      .from('product-images')
      .getPublicUrl(filePath);

    statusEl.textContent = 'Saving product details...';

    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pin,
        title,
        market_location,
        price_usd,
        image_url: publicUrlData.publicUrl
      })
    });
    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.error || 'Failed to save product.');
    }

    statusEl.textContent = 'Item published live!';
    document.getElementById('sellerForm').reset();
    await loadInformalProducts();
    setTimeout(() => {
      document.getElementById('sellerModal').classList.add('hidden');
      statusEl.textContent = '';
    }, 900);
  } catch (err) {
    statusEl.textContent = err.message;
  } finally {
    btn.disabled = false;
  }
}

// Initialize App
async function init() {
  renderCapeTownStores();
  refreshFeeDisplay();

  try {
    const cfgRes = await fetch('/api/config');
    appConfig = await cfgRes.json();
    if (appConfig.supabaseUrl && appConfig.supabaseAnonKey && window.supabase) {
      supabaseBrowserClient = window.supabase.createClient(
        appConfig.supabaseUrl,
        appConfig.supabaseAnonKey
      );
    }
  } catch (err) {
    console.warn('Using fallback config');
  }

  updateWhatsAppLinks();
  await loadInformalProducts();

  document.getElementById('addCartLinkBtn').addEventListener('click', () => addCartLinkField());
  document.getElementById('goodsTotal').addEventListener('input', refreshFeeDisplay);
  document.getElementById('orderForm').addEventListener('submit', handleOrderSubmit);
  document.getElementById('sendOrderWhatsappBtn').addEventListener('click', sendQuickWhatsAppOrder);
  document.getElementById('deliveryForm').addEventListener('submit', handleDeliveryConfirm);

  document.getElementById('openSellerBtn').addEventListener('click', () => {
    document.getElementById('sellerModal').classList.remove('hidden');
  });
  document.getElementById('closeSellerBtn').addEventListener('click', () => {
    document.getElementById('sellerModal').classList.add('hidden');
  });
  document.getElementById('sellerForm').addEventListener('submit', handleSellerUpload);
}

init();
