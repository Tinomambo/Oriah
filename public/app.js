let appConfig = {
  whatsappNumber: '27710000000',
  supabaseUrl: '',
  supabaseAnonKey: '',
  zarPerUsd: 17.4839
};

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
    name: 'PEP Stores',
    category: 'Budget Clothing, Kids & Home Essentials',
    location: 'Cape Town CBD / Canal Walk / Claremont',
    url: 'https://www.pepstores.com/'
  },
  {
    name: 'AYANA',
    category: 'Curated Women’s Fashion & Sets',
    location: 'Cape Town',
    url: 'https://ayana.co.za/'
  },
  {
    name: 'Lovisa South Africa',
    category: 'Jewellery & Hair Accessories',
    location: 'V&A Waterfront / Canal Walk / Cavendish',
    url: 'https://www.lovisajewellery.co.za/'
  },
  {
    name: 'MIMIQ',
    category: 'Women’s Fashion & Boutique Apparel',
    location: 'Cape Town',
    url: 'https://mimiq.co.za/shop/'
  },
  {
    name: 'Sheet Street',
    category: 'Bedding, Curtains & Home Décor',
    location: 'Canal Walk / Cape Gate / Parow',
    url: 'https://www.sheetstreet.com/'
  },
  {
    name: 'The Body Shop South Africa',
    category: 'Skincare, Body Butters & Fragrances',
    location: 'V&A Waterfront / Canal Walk / Cavendish',
    url: 'https://www.thebodyshop.co.za/'
  },
  {
    name: 'Typo',
    category: 'Stationery, Gifts & Travel Accessories',
    location: 'V&A Waterfront / Canal Walk / Cavendish',
    url: 'https://cottonon.com/ZA/typo/'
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

  const navBtn = document.getElementById('navWhatsappBtn');
  const floatBtn = document.getElementById('floatingWaBtn');
  const payBtn = document.getElementById('paymentWhatsappBtn');

  if (navBtn) navBtn.href = buildWhatsAppUrl(defaultMsg);
  if (floatBtn) floatBtn.href = buildWhatsAppUrl(defaultMsg);
  if (payBtn) payBtn.href = buildWhatsAppUrl(payMsg);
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

// Currency & Fee Helpers (USD & ZAR)
function formatDualCurrency(usdAmount) {
  const rate = Number(appConfig.zarPerUsd) || 17.4839;
  const usd = Number(usdAmount) || 0;
  const zar = usd * rate;
  return `$${usd.toFixed(2)} (R${zar.toFixed(2)})`;
}

function getGoodsInUsd() {
  const rawVal = parseFloat(document.getElementById('goodsTotal').value);
  if (Number.isNaN(rawVal) || rawVal <= 0) return 0;

  const currency = document.getElementById('orderCurrency')?.value || 'USD';
  const rate = Number(appConfig.zarPerUsd) || 17.4839;
  return currency === 'ZAR' ? rawVal / rate : rawVal;
}

function calculateFees(goodsUsd) {
  if (!goodsUsd || goodsUsd <= 0) {
    return { goodsUsd: 0, shoppingFeeUsd: 0, busFeeUsd: 0, totalUsd: 0 };
  }
  const shoppingFeeUsd = Math.max(10, goodsUsd * 0.10);
  const busFeeUsd = 15.00;
  const totalUsd = goodsUsd + shoppingFeeUsd + busFeeUsd;
  return { goodsUsd, shoppingFeeUsd, busFeeUsd, totalUsd };
}

function refreshFeeDisplay() {
  const goodsUsd = getGoodsInUsd();
  const { goodsUsd: g, shoppingFeeUsd: s, busFeeUsd: b, totalUsd: t } = calculateFees(goodsUsd);

  document.getElementById('displayGoods').textContent = formatDualCurrency(g);
  document.getElementById('displayShoppingFee').textContent = formatDualCurrency(s);
  document.getElementById('displayBusFee').textContent = formatDualCurrency(b);
  document.getElementById('displayGrandTotal').textContent = formatDualCurrency(t);

  const hint = document.getElementById('rateHint');
  if (hint) {
    hint.textContent = `Rate: 1 USD = R${Number(appConfig.zarPerUsd || 17.4839).toFixed(4)} ZAR`;
  }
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
      const screenshotMsg =
        'Hi ORIAH! I am sending screenshots of the items I would like you to shop for me in Cape Town.';
      const waHref = buildWhatsAppUrl(screenshotMsg);

      grid.innerHTML = `
        <div class="card" style="grid-column: 1 / -1; text-align: center; align-items: center; gap: 14px;">
          <p style="margin-bottom: 0; max-width: 620px;">
            No informal market items are listed right now. If you are finding it difficult to share links, feel free to send screenshots of what you want directly via WhatsApp!
          </p>
          <a href="${waHref}" target="_blank" rel="noopener" class="btn-whatsapp">Send Screenshots on WhatsApp</a>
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
          <div class="product-price">${formatDualCurrency(Number(item.price_usd))}</div>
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

window.addInformalItemToOrder = function (title, priceUsd) {
  const itemsBox = document.getElementById('itemsSummary');
  const goodsInput = document.getElementById('goodsTotal');
  const currency = document.getElementById('orderCurrency')?.value || 'USD';
  const rate = Number(appConfig.zarPerUsd) || 17.4839;

  const addedAmount = currency === 'ZAR' ? priceUsd * rate : priceUsd;
  const currentTotal = parseFloat(goodsInput.value) || 0;

  itemsBox.value = itemsBox.value
    ? `${itemsBox.value}\n- [Informal Market] ${title} ($${priceUsd.toFixed(2)})`
    : `- [Informal Market] ${title} ($${priceUsd.toFixed(2)})`;

  goodsInput.value = (currentTotal + addedAmount).toFixed(2);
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
  const currency = document.getElementById('orderCurrency')?.value || 'USD';
  const payload = {
    customer_name: document.getElementById('customerName').value,
    customer_whatsapp: document.getElementById('customerWhatsapp').value,
    catalogue_link: links.join('\n'),
    items_summary: document.getElementById('itemsSummary').value,
    goods_total: parseFloat(document.getElementById('goodsTotal').value),
    currency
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
    const totalUsd = Number(data.grand_total_usd ?? getGoodsInUsd());
    const dualTotalText = formatDualCurrency(totalUsd);
    document.getElementById('orderIdInput').value = refNumber;

    const waSummary = [
      `Hello ORIAH! I have placed a personal shopping order:`,
      `• Order Ref #: ${refNumber}`,
      `• Name: ${data.customer_name}`,
      `• Items: ${data.items_summary}`,
      links.length > 0 ? `• Cart Links:\n  ${links.join('\n  ')}` : null,
      `• Currency: ${currency}`,
      `• Grand Total: ${dualTotalText}`
    ].filter(Boolean).join('\n');

    receiptBox.innerHTML = `
      <strong>Order Created!</strong><br/>
      <strong>Order Reference #:</strong> <code>${refNumber}</code> (Save this to confirm bus delivery)<br/>
      <strong>Grand Total:</strong> ${dualTotalText}<br/><br/>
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
  const currency = document.getElementById('orderCurrency')?.value || 'USD';
  const { totalUsd } = calculateFees(getGoodsInUsd());
  const dualTotalText = formatDualCurrency(totalUsd);

  const msg = [
    `Hi ORIAH! I'd like to share my Cape Town shopping list:`,
    `• Name: ${name}`,
    `• Items: ${items}`,
    links.length > 0 ? `• Cart Links:\n  ${links.join('\n  ')}` : null,
    `• Currency: ${currency}`,
    `• Estimated Total: ${dualTotalText}`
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

// Initialize App
async function init() {
  renderCapeTownStores();
  refreshFeeDisplay();

  try {
    const cfgRes = await fetch('/api/config');
    appConfig = await cfgRes.json();
  } catch (err) {
    console.warn('Using fallback config');
  }

  refreshFeeDisplay();
  updateWhatsAppLinks();
  await loadInformalProducts();

  document.getElementById('addCartLinkBtn').addEventListener('click', () => addCartLinkField());
  document.getElementById('orderCurrency').addEventListener('change', refreshFeeDisplay);
  document.getElementById('goodsTotal').addEventListener('input', refreshFeeDisplay);
  document.getElementById('orderForm').addEventListener('submit', handleOrderSubmit);
  document.getElementById('sendOrderWhatsappBtn').addEventListener('click', sendQuickWhatsAppOrder);
  document.getElementById('deliveryForm').addEventListener('submit', handleDeliveryConfirm);
}

init();
