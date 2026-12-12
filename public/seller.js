let verifiedPin = '';
let supabaseBrowserClient = null;

function isSafeHttpUrl(rawUrl) {
  try {
    const parsed = new URL(String(rawUrl || '').trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderOrderLinks(catalogueLinkText) {
  if (!catalogueLinkText) return '';

  const lines = String(catalogueLinkText)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return '';

  const linkItems = lines.map((line, index) => {
    if (isSafeHttpUrl(line)) {
      const safeHref = line.replace(/"/g, '&quot;');
      return `
        <a href="${safeHref}" target="_blank" rel="noopener noreferrer" class="btn-outline" style="padding: 6px 10px; font-size: 0.82rem; word-break: break-all;">
          🔗 Open Cart Link ${lines.length > 1 ? index + 1 : ''}: ${line}
        </a>
      `;
    }
    return `<span style="font-size: 0.85rem; word-break: break-all;">${line}</span>`;
  });

  return `
    <div style="margin: 8px 0; display: flex; flex-direction: column; gap: 6px;">
      <strong style="font-size: 0.85rem;">Customer Cart Links:</strong>
      ${linkItems.join('')}
    </div>
  `;
}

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

async function fetchSellerProducts() {
  const container = document.getElementById('sellerProductsList');
  container.innerHTML = '<p style="color: var(--text-muted);">Loading uploaded items...</p>';

  try {
    const res = await fetch('/api/products');
    const products = await res.json();

    if (!Array.isArray(products) || products.length === 0) {
      container.innerHTML = '<p style="color: var(--text-muted);">No items uploaded yet.</p>';
      return;
    }

    container.innerHTML = products.map((item) => `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px; border: 1px solid var(--border-gold); border-radius: 10px; background: var(--bg-champagne);">
        <div style="display: flex; align-items: center; gap: 12px; min-width: 0;">
          <img src="${item.image_url}" alt="${item.title}" style="width: 56px; height: 56px; object-fit: cover; border-radius: 8px; flex-shrink: 0;" />
          <div style="min-width: 0;">
            <strong style="display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${item.title}</strong>
            <span style="font-size: 0.84rem; color: var(--text-muted); display: block;">${item.market_location}</span>
            <strong style="font-size: 0.9rem; color: var(--gold-dark);">$${Number(item.price_usd).toFixed(2)} USD</strong>
          </div>
        </div>
        <button
          type="button"
          class="btn-outline"
          style="border-color: #9e2a2b; color: #9e2a2b; padding: 6px 12px; font-size: 0.82rem; flex-shrink: 0;"
          onclick="deleteUploadedProduct('${item.id}', '${item.title.replace(/'/g, "\\'")}')"
        >
          Delete
        </button>
      </div>
    `).join('');
  } catch (err) {
    container.innerHTML = '<p style="color: #9e2a2b;">Unable to load uploaded items.</p>';
  }
}

window.deleteUploadedProduct = async function (productId, title) {
  if (!confirm(`Remove "${title}" from the storefront (out of stock)?`)) {
    return;
  }

  try {
    const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
      headers: { 'x-seller-pin': verifiedPin }
    });
    const data = await res.json();

    if (!res.ok) {
      alert(data.error || 'Could not delete item.');
      return;
    }

    await fetchSellerProducts();
  } catch (err) {
    alert('Network error deleting item.');
  }
};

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

    container.innerHTML = data.map((order) => {
      const cleanWa = String(order.customer_whatsapp || '').replace(/[^\d]/g, '');
      const waChatBtn = cleanWa
        ? `<a href="https://wa.me/${cleanWa}" target="_blank" rel="noopener noreferrer" class="btn-whatsapp" style="padding: 5px 10px; font-size: 0.8rem;">Chat Customer</a>`
        : '';

      return `
        <div style="padding: 14px; border: 1px solid var(--border-gold); border-radius: 10px; background: var(--bg-champagne);">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 6px; flex-wrap: wrap;">
            <strong>Ref #${order.reference_no || order.id} — ${order.customer_name}</strong>
            <strong style="color: var(--gold-dark);">$${Number(order.grand_total).toFixed(2)}</strong>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap;">
            <span style="font-size: 0.88rem; color: var(--text-muted);">WhatsApp: ${order.customer_whatsapp}</span>
            ${waChatBtn}
          </div>
          <div style="font-size: 0.9rem; white-space: pre-line; margin-bottom: 6px;">${order.items_summary}</div>
          ${renderOrderLinks(order.catalogue_link)}
          <div style="font-size: 0.85rem; margin-top: 6px;">
            <strong>Delivery:</strong> ${order.delivery_confirmed ? `${order.bus_operator} (Waybill: ${order.waybill_number})` : 'Pending confirmation'}
          </div>
        </div>
      `;
    }).join('');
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
  await Promise.all([fetchSellerOrders(), fetchSellerProducts()]);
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
    const fileExt = file.name.split('.').pop() || 'jpg';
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
    await fetchSellerProducts();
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
document.getElementById('refreshProductsBtn').addEventListener('click', fetchSellerProducts);
