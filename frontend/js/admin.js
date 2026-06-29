import { getCurrentUser, isLoggedIn, getAuthToken } from './auth.js';

/* ═════════════════════════════════════════════
   ADMIN ACCESS GUARD — runs before anything else
═════════════════════════════════════════════ */

const currentUser = getCurrentUser();

if (!isLoggedIn() || !currentUser?.isAdmin) {
  window.location.href = '/index.html';
}

const API_URL = 'http://127.0.0.1:8000';

/* ═════════════════════════════════════════════
   AUTHENTICATED FETCH HELPER
   All admin-only backend routes require a Bearer
   token now — this attaches it automatically.
═════════════════════════════════════════════ */

async function authFetch(path, options = {}) {
  const token = getAuthToken();
  const headers = { ...(options.headers || {}) };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return fetch(`${API_URL}${path}`, { ...options, headers });
}

/* ═════════════════════════════════════════════
   TAB SWITCHING
═════════════════════════════════════════════ */

const tabLinks = document.querySelectorAll('[data-tab]');
const productsSection = document.getElementById('products-section');
const manageProductsSection = document.getElementById('manage-products-section');
const usersSection = document.getElementById('users-section');
const ordersSection = document.getElementById('orders-section');

tabLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    const tab = link.dataset.tab;

    tabLinks.forEach((l) => l.classList.remove('active'));
    link.classList.add('active');

    productsSection.style.display = 'none';
    manageProductsSection.style.display = 'none';
    usersSection.style.display = 'none';
    ordersSection.style.display = 'none';

    if (tab === 'products') {
      productsSection.style.display = 'block';
    } else if (tab === 'manage-products') {
      manageProductsSection.style.display = 'block';
      loadProducts();
    } else if (tab === 'users') {
      usersSection.style.display = 'block';
      loadUsers();
    } else if (tab === 'orders') {
      ordersSection.style.display = 'block';
      loadOrders();
    }
  });
});

/* ═════════════════════════════════════════════
   SHARED HELPERS
═════════════════════════════════════════════ */

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(dateStr) {
  try {
    return new Date(dateStr).toLocaleDateString();
  } catch {
    return dateStr;
  }
}

function money(value) {
  return `PKR ${Number(value || 0).toLocaleString('en-PK')}`;
}

async function uploadFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  const res = await authFetch('/upload-image', { method: 'POST', body: formData });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Upload failed');
  }
  const data = await res.json();
  return data.image_url;
}

/* ═════════════════════════════════════════════
   PRODUCT CREATION
═════════════════════════════════════════════ */

const fileInput = document.getElementById('productImage');
const preview = document.getElementById('imagePreview');
const extraImagePreviews = document.getElementById('extraImagePreviews');
let createExtraUrls = [];

fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  if (!file) return;
  preview.src = URL.createObjectURL(file);
  preview.style.display = 'block';
});

document.getElementById('addExtraImageBtn').addEventListener('click', async () => {
  const input = document.getElementById('productExtraImage');
  const file = input.files[0];
  if (!file) { alert('Please select an image file first.'); return; }
  if (createExtraUrls.length >= 4) { alert('Maximum 4 extra images allowed.'); return; }

  const btn = document.getElementById('addExtraImageBtn');
  btn.disabled = true;
  btn.textContent = 'Uploading…';

  try {
    const image_url = await uploadFile(file);
    createExtraUrls.push(image_url);
    document.getElementById('extraImageUrls').value = createExtraUrls.join(',');
    appendThumb(extraImagePreviews, image_url, (url) => {
      createExtraUrls = createExtraUrls.filter(u => u !== url);
      document.getElementById('extraImageUrls').value = createExtraUrls.join(',');
    });
    input.value = '';
  } catch (err) {
    alert(`Upload failed: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Add Image';
  }
});

document.getElementById('productForm').addEventListener('submit', async (event) => {
  event.preventDefault();

  const file = fileInput.files[0];
  if (!file) {
    alert('Please select a primary image.');
    return;
  }

  const submitBtn = event.target.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Uploading…';

  let image_url;
  try {
    image_url = await uploadFile(file);
  } catch (err) {
    alert(`Image upload failed: ${err.message}`);
    submitBtn.disabled = false;
    submitBtn.textContent = 'Create Product';
    return;
  }

  submitBtn.textContent = 'Saving product…';

  const payload = {
    name: document.getElementById('productName').value,
    description: document.getElementById('productDescription').value || '',
    price: Number(document.getElementById('productPrice').value),
    stock: Number(document.getElementById('productStock').value) || 0,
    image_url,
    images: document.getElementById('extraImageUrls').value.trim() || null,
    category: document.getElementById('productCategory').value,
    brand: document.getElementById('productBrand').value || 'Unknown',
    colors: document.getElementById('productColors').value.trim() || null,
    sizes: document.getElementById('productSizes').value.trim() || null,
    featured: document.getElementById('productFeatured').checked,
    best_seller: document.getElementById('productBestSeller').checked,
    trending: document.getElementById('productTrending').checked,
    new_arrival: document.getElementById('productNewArrival').checked,
  };

  try {
    const productRes = await authFetch('/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!productRes.ok) {
      const err = await productRes.json();
      alert(`Product creation failed: ${JSON.stringify(err.detail)}`);
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Product';
      return;
    }

    alert('Product created successfully!');
    event.target.reset();
    preview.style.display = 'none';
    createExtraUrls = [];
    extraImagePreviews.innerHTML = '';
    document.getElementById('extraImageUrls').value = '';
  } catch (err) {
    alert('Could not reach the server to save the product.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Create Product';
  }
});

/* ═════════════════════════════════════════════
   PRODUCT MANAGEMENT (list / edit / delete)
═════════════════════════════════════════════ */

const productsTableBody = document.getElementById('productsTableBody');
const editProductModal = document.getElementById('editProductModal');
const editProductForm = document.getElementById('editProductForm');
const editProductImageInput = document.getElementById('editProductImage');
const editImagePreview = document.getElementById('editImagePreview');
const editExtraImagePreviews = document.getElementById('editExtraImagePreviews');

let currentEditProductImageUrl = null;
let editExtraUrls = [];

// ── shared thumb builder used by both create and edit ──
function appendThumb(container, url, onRemove) {
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:relative;display:inline-block;margin:4px;';
  wrap.dataset.url = url;
  wrap.innerHTML = `
    <img src="${url}" style="width:70px;height:70px;object-fit:cover;border-radius:6px;display:block;">
    <button type="button" style="position:absolute;top:-6px;right:-6px;background:#e53e3e;color:#fff;border:none;border-radius:50%;width:20px;height:20px;cursor:pointer;font-size:11px;line-height:1;">✕</button>
  `;
  wrap.querySelector('button').addEventListener('click', () => {
    onRemove(url);
    wrap.remove();
  });
  container.appendChild(wrap);
}

editProductImageInput.addEventListener('change', () => {
  const file = editProductImageInput.files[0];
  if (!file) return;
  editImagePreview.src = URL.createObjectURL(file);
});

document.getElementById('editAddExtraImageBtn').addEventListener('click', async () => {
  const input = document.getElementById('editExtraImage');
  const file = input.files[0];
  if (!file) { alert('Please select an image file first.'); return; }
  if (editExtraUrls.length >= 4) { alert('Maximum 4 extra images allowed.'); return; }

  const btn = document.getElementById('editAddExtraImageBtn');
  btn.disabled = true;
  btn.textContent = 'Uploading…';

  try {
    const image_url = await uploadFile(file);
    editExtraUrls.push(image_url);
    document.getElementById('editExtraImageUrls').value = editExtraUrls.join(',');
    appendThumb(editExtraImagePreviews, image_url, (url) => {
      editExtraUrls = editExtraUrls.filter(u => u !== url);
      document.getElementById('editExtraImageUrls').value = editExtraUrls.join(',');
    });
    input.value = '';
  } catch (err) {
    alert(`Upload failed: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Add Image';
  }
});

async function loadProducts() {
  productsTableBody.innerHTML = '<tr><td colspan="6">Loading products…</td></tr>';

  try {
    const res = await fetch(`${API_URL}/products`);

    if (!res.ok) {
      productsTableBody.innerHTML = '<tr><td colspan="6">Failed to load products.</td></tr>';
      return;
    }

    const products = await res.json();

    if (!products.length) {
      productsTableBody.innerHTML = '<tr><td colspan="6">No products found.</td></tr>';
      return;
    }

    productsTableBody.innerHTML = products.map((p) => `
      <tr data-product-id="${p.id}">
        <td><img src="${p.image_url || ''}" alt="${escapeHtml(p.name)}" style="width:50px;height:50px;object-fit:cover;border-radius:6px;"></td>
        <td>${escapeHtml(p.name)}</td>
        <td>${escapeHtml(p.category || '—')}</td>
        <td>PKR ${Number(p.price).toLocaleString('en-PK')}</td>
        <td>${p.stock}</td>
        <td>
          <button class="btn btn-secondary" data-action="edit-product" data-product-id="${p.id}">Edit</button>
          <button class="btn btn-secondary" data-action="delete-product" data-product-id="${p.id}">Delete</button>
        </td>
      </tr>
    `).join('');

  } catch (err) {
    productsTableBody.innerHTML = '<tr><td colspan="6">Could not reach the server.</td></tr>';
  }
}

productsTableBody.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;

  const productId = button.dataset.productId;
  const action = button.dataset.action;

  if (action === 'edit-product') {
    await openEditProductModal(productId);
  }

  if (action === 'delete-product') {
    const confirmed = confirm('Are you sure you want to delete this product? This cannot be undone.');
    if (!confirmed) return;

    try {
      const res = await authFetch(`/products/${productId}`, { method: 'DELETE' });

      if (res.status === 204) {
        loadProducts();
      } else {
        const err = await res.json();
        alert(`Failed to delete product: ${err.detail}`);
      }
    } catch (err) {
      alert('Could not reach the server to delete the product.');
    }
  }
});

async function openEditProductModal(productId) {
  try {
    const res = await fetch(`${API_URL}/products`);
    const products = await res.json();
    const product = products.find((p) => String(p.id) === String(productId));

    if (!product) { alert('Product not found.'); return; }

    document.getElementById('editProductId').value = product.id;
    document.getElementById('editProductName').value = product.name || '';
    document.getElementById('editProductDescription').value = product.description || '';
    document.getElementById('editProductPrice').value = product.price ?? 0;
    document.getElementById('editProductStock').value = product.stock ?? 0;
    document.getElementById('editProductCategory').value = product.category || 'men';
    document.getElementById('editProductBrand').value = product.brand || '';

    document.getElementById('editProductColors').value = Array.isArray(product.colors)
      ? product.colors.join(', ')
      : (product.colors || '');
    document.getElementById('editProductSizes').value = Array.isArray(product.sizes)
      ? product.sizes.join(', ')
      : (product.sizes || '');

    document.getElementById('editProductFeatured').checked = Boolean(product.featured);
    document.getElementById('editProductBestSeller').checked = Boolean(product.bestSeller);
    document.getElementById('editProductTrending').checked = Boolean(product.trending);
    document.getElementById('editProductNewArrival').checked = Boolean(product.newArrival);

    // ── primary image ──
    currentEditProductImageUrl = product.image_url || null;
    editImagePreview.src = currentEditProductImageUrl || '';
    editProductImageInput.value = '';

    // ── extra images — reset then pre-load existing ──
    editExtraUrls = [];
    editExtraImagePreviews.innerHTML = '';
    document.getElementById('editExtraImageUrls').value = '';

    if (product.images) {
      const existing = String(product.images).split(',').map(s => s.trim()).filter(Boolean);
      existing.forEach(url => {
        editExtraUrls.push(url);
        appendThumb(editExtraImagePreviews, url, (u) => {
          editExtraUrls = editExtraUrls.filter(x => x !== u);
          document.getElementById('editExtraImageUrls').value = editExtraUrls.join(',');
        });
      });
      document.getElementById('editExtraImageUrls').value = editExtraUrls.join(',');
    }

    editProductModal.classList.add('active');
    document.body.classList.add('modal-open');
  } catch (err) {
    alert('Could not load product details.');
  }
}

function closeEditProductModal() {
  editProductModal.classList.remove('active');
  document.body.classList.remove('modal-open');
}

document.getElementById('cancelEditProduct').addEventListener('click', closeEditProductModal);

editProductForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const productId = document.getElementById('editProductId').value;
  const submitBtn = editProductForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving…';

  let image_url = currentEditProductImageUrl;

  const newFile = editProductImageInput.files[0];
  if (newFile) {
    try {
      image_url = await uploadFile(newFile);
    } catch (err) {
      alert(`Image upload failed: ${err.message}`);
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save Changes';
      return;
    }
  }

  const payload = {
    name: document.getElementById('editProductName').value,
    description: document.getElementById('editProductDescription').value || '',
    price: Number(document.getElementById('editProductPrice').value),
    stock: Number(document.getElementById('editProductStock').value) || 0,
    image_url,
    images: document.getElementById('editExtraImageUrls').value.trim() || null,
    category: document.getElementById('editProductCategory').value,
    brand: document.getElementById('editProductBrand').value || 'Unknown',
    colors: document.getElementById('editProductColors').value.trim() || null,
    sizes: document.getElementById('editProductSizes').value.trim() || null,
    featured: document.getElementById('editProductFeatured').checked,
    best_seller: document.getElementById('editProductBestSeller').checked,
    trending: document.getElementById('editProductTrending').checked,
    new_arrival: document.getElementById('editProductNewArrival').checked,
  };

  try {
    const res = await authFetch(`/products/${productId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json();
      alert(`Update failed: ${JSON.stringify(err.detail)}`);
      return;
    }

    closeEditProductModal();
    loadProducts();
  } catch (err) {
    alert('Could not reach the server to update the product.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save Changes';
  }
});

/* ═════════════════════════════════════════════
   USER MANAGEMENT
═════════════════════════════════════════════ */

const usersTableBody = document.getElementById('usersTableBody');
const editUserModal = document.getElementById('editUserModal');
const editUserForm = document.getElementById('editUserForm');

async function loadUsers() {
  usersTableBody.innerHTML = '<tr><td colspan="7">Loading users…</td></tr>';

  try {
    const res = await authFetch('/users');

    if (!res.ok) {
      usersTableBody.innerHTML = '<tr><td colspan="7">Failed to load users.</td></tr>';
      return;
    }

    const users = await res.json();

    if (!users.length) {
      usersTableBody.innerHTML = '<tr><td colspan="7">No users found.</td></tr>';
      return;
    }

    usersTableBody.innerHTML = users.map((user) => `
      <tr data-user-id="${user.id}">
        <td>${user.id}</td>
        <td>${escapeHtml(user.name)}</td>
        <td>${escapeHtml(user.email)}</td>
        <td>${escapeHtml(user.phone || '')}</td>
        <td>${user.is_admin ? '✅' : '—'}</td>
        <td>${formatDate(user.created_at)}</td>
        <td>
          <button class="btn btn-secondary" data-action="edit-user" data-user-id="${user.id}">Edit</button>
          <button class="btn btn-secondary" data-action="delete-user" data-user-id="${user.id}">Delete</button>
        </td>
      </tr>
    `).join('');

  } catch (err) {
    usersTableBody.innerHTML = '<tr><td colspan="7">Could not reach the server.</td></tr>';
  }
}

usersTableBody.addEventListener('click', async (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;

  const userId = button.dataset.userId;
  const action = button.dataset.action;

  if (action === 'edit-user') {
    openEditModal(userId);
  }

  if (action === 'delete-user') {
    const confirmed = confirm('Are you sure you want to delete this user? This will also permanently delete all of their orders. This cannot be undone.');
    if (!confirmed) return;

    try {
      const res = await authFetch(`/users/${userId}`, { method: 'DELETE' });

      if (res.status === 204) {
        loadUsers();
      } else {
        const err = await res.json();
        alert(`Failed to delete user: ${err.detail}`);
      }
    } catch (err) {
      alert('Could not reach the server to delete the user.');
    }
  }
});

function openEditModal(userId) {
  const row = document.querySelector(`tr[data-user-id="${userId}"]`);
  if (!row) return;

  const name = row.children[1].textContent;
  const email = row.children[2].textContent;
  const phone = row.children[3].textContent;
  const isAdmin = row.children[4].textContent.includes('✅');

  document.getElementById('editUserId').value = userId;
  document.getElementById('editUserName').value = name;
  document.getElementById('editUserEmail').value = email;
  document.getElementById('editUserPhone').value = phone;
  document.getElementById('editUserIsAdmin').checked = isAdmin;

  editUserModal.classList.add('active');
  document.body.classList.add('modal-open');
}

function closeEditModal() {
  editUserModal.classList.remove('active');
  document.body.classList.remove('modal-open');
}

document.getElementById('cancelEditUser').addEventListener('click', closeEditModal);

editUserForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const userId = document.getElementById('editUserId').value;
  const submitBtn = editUserForm.querySelector('button[type="submit"]');
  submitBtn.disabled = true;
  submitBtn.textContent = 'Saving…';

  const payload = {
    name: document.getElementById('editUserName').value,
    email: document.getElementById('editUserEmail').value,
    phone: document.getElementById('editUserPhone').value,
    is_admin: document.getElementById('editUserIsAdmin').checked,
  };

  try {
    const res = await authFetch(`/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json();
      alert(`Update failed: ${err.detail}`);
      return;
    }

    closeEditModal();
    loadUsers();
  } catch (err) {
    alert('Could not reach the server to update the user.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Save Changes';
  }
});

/* ═════════════════════════════════════════════
   ORDERS (admin view — all orders)
═════════════════════════════════════════════ */

const ordersTableBody = document.getElementById('ordersTableBody');

async function loadOrders() {
  ordersTableBody.innerHTML = '<tr><td colspan="8">Loading orders…</td></tr>';

  try {
    const res = await authFetch('/orders');

    if (!res.ok) {
      ordersTableBody.innerHTML = '<tr><td colspan="8">Failed to load orders.</td></tr>';
      return;
    }

    const orders = await res.json();

    if (!orders.length) {
      ordersTableBody.innerHTML = '<tr><td colspan="8">No orders found.</td></tr>';
      return;
    }

    ordersTableBody.innerHTML = orders.map((order) => `
      <tr data-order-id="${order.id}">
        <td>#${order.id}</td>

        <td>
          ${escapeHtml(order.user?.name || `User #${order.user_id}`)}
        </td>

        <td>
          ${escapeHtml(order.user?.phone || '—')}
        </td>

        <td>
          ${money(order.total)}
        </td>

        <td>
          ${escapeHtml(order.status || '—')}
        </td>

        <td>
          ${order.street
            ? `${escapeHtml(order.street)}, ${escapeHtml(order.city)}, ${escapeHtml(order.province)} ${escapeHtml(order.postal_code)}`
            : '—'}
        </td>

        <td>
          ${(order.items || []).map((item) =>
            `
            ${escapeHtml(item.product?.name || `Product #${item.product_id}`)}
            × ${item.quantity}
            ${item.size ? ` · Size ${escapeHtml(item.size)}` : ''}
            ${item.color ? ` · ${escapeHtml(item.color)}` : ''}
            `
          ).join('<br>') || '—'}
        </td>

        <td>
          ${formatDate(order.created_at)}
        </td>
        <td>

          ${
          order.status !== "dispatched" && order.status !== "cancelled"

          ?

          `

          <button
          class="btn btn-primary"
          onclick="dispatchOrder(${order.id})">

          Dispatch

          </button>

          `

          :

          "—"

          }

        </td>

      </tr>
    `).join('');

  } catch (err) {
    ordersTableBody.innerHTML = '<tr><td colspan="8">Could not reach the server.</td></tr>';
  }

  window.dispatchOrder = async function(orderId) {
    const confirmDispatch = confirm(
      "Are you sure you want to dispatch this order?"
    );

    if(!confirmDispatch) return;
    try {
      const res = await authFetch(
        `/orders/${orderId}/dispatch`,
        {
          method:"PUT"
        }

      );
      const data = await res.json();
      if(!res.ok){
        alert(
          data.detail || "Dispatch failed"
        );
        return;
      }
      alert(data.message);
      loadOrders();
    } catch(error){
      alert(
        "Could not connect to server"
      );
    }
  }
}