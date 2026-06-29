import {
  isValidEmail,
  validateLoginFields,
  validateRegisterFields,
  getCurrentUser,
  registerUser,
  loginUser,
  logoutUser,
  isLoggedIn,
  getAuthToken,
  sendRegisterOtp,
  verifyRegisterOtp,
} from './auth.js';

import { heroSlides, renderHeroSlider } from './slider.js';

import {
  getAllProducts,
  getBrands,
  getRelatedProducts,
  getProductsByCategory,
  getProductById,
  productSubcategories
} from './products.js';

import {
  getCart,
  addToCart,
  removeFromCart,
  updateCartQuantity,
  clearCart,
  getCartCount,
  getCartSubtotal,
  addRecentlyViewed,
} from './cart.js';

const API_BASE_URL = 'http://127.0.0.1:8000';

const appState = {
  page: document.body.dataset.page || 'home',
  category: document.body.dataset.category || 'men',
  mode: document.body.dataset.mode || 'login',

  productId:
    new URLSearchParams(window.location.search).get('id') ||
    getAllProducts()[0]?.id ||
    null,

  heroApi: null,

  filters: {
    query: '',
    price: 'all',
    size: 'all',
    brand: 'all',
    subcategory: 'all',
  },

  activeSlide: 0,

  guestPromptShown:
    sessionStorage.getItem('Urban steps.guestPromptShown') === '1',
};

const pageRoutes = {
  home: '/index.html',
  men: '/pages/men.html',
  women: '/pages/women.html',
  kids: '/pages/kids.html',
  cart: '/pages/cart.html',
  login: '/pages/login.html',
  register: '/pages/register.html',
  details: '/pages/product-details.html',
  admin: '/pages/admin.html',
};

const currency = new Intl.NumberFormat('en-PK', { style: 'currency', currency: 'PKR' });

function money(value) {
  return currency.format(value);
}

function pageLink(page, params = '') {
  return `${pageRoutes[page]}${params}`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toast(message, tone = 'default') {
  const area = document.getElementById('toastArea');
  if (!area) return;

  const node = document.createElement('div');
  node.className = `toast toast-${tone}`;
  node.textContent = message;
  area.appendChild(node);
  window.setTimeout(() => node.remove(), 3000);
}

function shellTemplate() {
  return `
    <div class="site-shell">
      <div class="loading-bar" id="loadingBar" aria-hidden="true"></div>
      <header class="topbar">
        <div class="container topbar-inner">
          <button class="icon-btn menu-toggle" data-action="open-menu" aria-label="Open menu">☰</button>
          <a class="brand" href="${pageLink('home')}">
            <span class="brand-mark">U</span>
            <span class="brand-text">Urban steps</span>
          </a>
          <div class="nav-actions">
            <a class="icon-btn" href="${pageLink('home')}" aria-label="Home">⌂</a>
            <button class="icon-btn" data-action="theme-toggle" aria-label="Toggle theme">◐</button>
            <a class="icon-btn" href="${pageLink('cart')}" aria-label="Cart">
              ♡
              <span class="badge" id="cartBadge">0</span>
            </a>
            <a class="icon-btn" href="${pageLink('login')}" aria-label="Profile">
              <svg class="user-icon" viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="4"></circle>
                <path d="M4 21c0-4 3.5-7 8-7s8 3 8 7"></path>
              </svg>
            </a>
            <button class="icon-btn" id="logoutBtn" aria-label="Logout" title="Logout">⏻</button>
          </div>
        </div>
      </header>

      <div class="sidebar-overlay" data-action="close-menu"></div>
      <aside class="sidebar" aria-label="Main navigation">
        <div class="sidebar-header">
          <div class="brand-line">
            <span class="brand-mark">U</span>
            <span class="brand-text">Urban steps</span>
          </div>
          <button class="icon-btn close-btn" data-action="close-menu" aria-label="Close menu">✕</button>
        </div>
        <nav class="sidebar-links">
          <a class="menu-link" href="${pageLink('home')}">Home</a>
          <a class="menu-link" href="${pageLink('home')}#men-shoes">Men's Shoes</a>
          <a class="menu-link" href="${pageLink('home')}#women-shoes">Women's Shoes</a>
          <a class="menu-link" href="${pageLink('home')}#kids-shoes">Kids' Shoes</a>
          <a class="menu-link" href="${pageLink('cart')}">Cart</a>
        </nav>
        <div align="center" class="sidebar-footer">Premium footwear for everyday performance, elevated style, and a polished shopping journey.</div>
      </aside>

      <main id="mainContent"></main>

      <footer class="footer">
        <div class="container">
          <div class="footer-grid grid-gap">
            <div>
              <div class="brand-line" style="margin-bottom:14px;">
                <span class="brand-mark">U</span>
                <span class="brand-text">Urban steps</span>
              </div>
              <p class="footer-copy">Your go-to spot for branded pre-loved shoes, stylish slide slippers, and quality school bags.Premium brands. Great condition. Affordable prices.</p>
            </div>
            <div>
              <h4>About Company</h4>
              <ul>
                <li>Premium footwear selection</li>
                <li>Responsive shopping experience</li>
                <li>Backend-ready architecture</li>
              </ul>
            </div>
            <div>
              <h4>Quick Links</h4>
              <ul>
                <li><a class="quick-link" href="${pageLink('home')}">Home</a></li>
                <li><a class="quick-link" href="${pageLink('men')}">Men Shoes</a></li>
                <li><a class="quick-link" href="${pageLink('women')}">Women Shoes</a></li>
                <li><a class="quick-link" href="${pageLink('kids')}">Kids Shoes</a></li>
              </ul>
            </div>
            <div id="contact">
              <h4>Contact</h4>
              <ul>
                <li>Email: urbansteps26@gmail.com</li>
                <li>Phone: +92 334 3098568</li>
                <li>Social: <a href="https://www.facebook.com/share/1D5iihso8V/" target="_blank">Facebook</a></li>
                <li>Address: Block 13, Federal B Area, Near Aziza Hussaini Hospital., Karachi, Pakistan</li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <div>Privacy Policy · Terms & Conditions</div>
            <div>© 2026 Urban steps. All rights reserved.</div>
          </div>
        </div>
      </footer>

      <div class="modal" id="promptModal" aria-hidden="true">
        <div class="modal-card">
          <h2 id="promptTitle">Please login to access all features of Urban steps.</h2>
          <p class="muted" id="promptText">Create an account or sign in to continue.</p>
          <div class="modal-actions">
            <a class="btn btn-primary" id="promptLogin" href="${pageLink('login')}">Login</a>
            <a class="btn btn-secondary" id="promptRegister" href="${pageLink('register')}">Register</a>
            <button class="btn btn-secondary" data-action="close-prompt">Cancel</button>
          </div>
        </div>
      </div>
      <div class="modal" id="checkoutModal">
        <div class="modal-card">
          <h2>Select Payment Method</h2>
          <label>
            <input 
            type="radio"
            name="payment"
            value="online">
            Online Payment
          </label>
          <p class="muted">
          Online payment coming soon 🚀
          </p>
          <label>
            <input 
            type="radio"
            name="payment"
            value="cod">
            Cash on Delivery
          </label>
            <p>
            COD Charges:
            <strong>PKR 200</strong>
            </p>
            <div id="checkoutTotal"></div>
            <div class="modal-actions">
              <button 
              class="btn btn-primary"
              id="confirmCheckout">
              Confirm Order
              </button>
              <button 
              class="btn btn-secondary"
              id="closeCheckout">
              Cancel
              </button>
            </div>
        </div>
      </div>
      <div class="toast-area" id="toastArea"></div>
    </div>
  `;
}

function showLoading() {
  const bar = document.getElementById('loadingBar');
  if (!bar) return;
  bar.style.opacity = '1';
  bar.style.transform = 'scaleX(0.15)';
  window.requestAnimationFrame(() => {
    bar.style.transform = 'scaleX(1)';
  });
}

function hideLoading() {
  const bar = document.getElementById('loadingBar');
  if (!bar) return;
  bar.style.opacity = '0';
}

function setActiveMenuState(open) {
  document.body.classList.toggle('menu-open', open);
}

function openPrompt(title, text) {
  const modal = document.getElementById('promptModal');
  if (!modal) return;
  document.getElementById('promptTitle').textContent = title;
  document.getElementById('promptText').textContent = text;
  modal.classList.add('active');
  document.body.classList.add('modal-open');
}

function closePrompt() {
  const modal = document.getElementById('promptModal');
  if (!modal) return;
  modal.classList.remove('active');
  if (!document.querySelector('.modal.active')) {
    document.body.classList.remove('modal-open');
  }
}

function requireLogin(actionTitle, actionMessage) {
  if (isLoggedIn()) return true;
  openPrompt(actionTitle, actionMessage);
  return false;
}

function updateLogoutButton() {
  const logoutBtn = document.getElementById('logoutBtn');
  if (!logoutBtn) return;
  logoutBtn.style.display = isLoggedIn() ? 'inline-flex' : 'none';
}

function renderHome() {
  const menProducts = getProductsByCategory('men').slice(0, 8);
  const womenProducts = getProductsByCategory('women').slice(0, 8);
  const kidsProducts = getProductsByCategory('kids').slice(0, 8);
  const allProducts = getAllProducts();

  const main = document.getElementById('mainContent');
  main.innerHTML = `
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-slider">
          <div id="heroSlides" class="slides"></div>
          <div class="hero-copy">
            <div class="eyebrow">Explore Our Premium Collection</div>
            <h1>Step Into Style</h1>
            <p>Discover premium sneakers, runners, lifestyle shoes, and luxury essentials crafted for modern shopping experiences.</p>
            <div class="btn-row">
              <a class="btn btn-secondary" href="${pageLink('home')}#men-shoes">Browse Categories</a>
            </div>
          </div>
          <div class="slider-dots" id="heroDots"></div>
          <div class="hero-controls">
            <button class="icon-btn" data-action="prev-slide" aria-label="Previous slide">‹</button>
            <button class="icon-btn" data-action="next-slide" aria-label="Next slide">›</button>
          </div>
        </div>
      </div>
    </section>

    <section class="section container" id="men-shoes">
      <div class="section-header">
        <div>
          <div class="eyebrow">Men</div>
          <h2 class="section-title">Men's Shoes</h2>
        </div>
        <a class="btn btn-secondary" href="${pageLink('men')}">View All</a>
      </div>
      <div class="products-grid" id="menGrid"></div>
    </section>

    <section class="section container" id="women-shoes">
      <div class="section-header">
        <div>
          <div class="eyebrow">Women</div>
          <h2 class="section-title">Women's Shoes</h2>
        </div>
        <a class="btn btn-secondary" href="${pageLink('women')}">View All</a>
      </div>
      <div class="products-grid" id="womenGrid"></div>
    </section>

    <section class="section container" id="kids-shoes">
      <div class="section-header">
        <div>
          <div class="eyebrow">Kids</div>
          <h2 class="section-title">Kids' Shoes</h2>
        </div>
        <a class="btn btn-secondary" href="${pageLink('kids')}">View All</a>
      </div>
      <div class="products-grid" id="kidsGrid"></div>
    </section>
  `;

  renderHeroSlider({
    mount: document.getElementById('heroSlides'),
    dotsMount: document.getElementById('heroDots'),
    prevButton: main.querySelector('[data-action="prev-slide"]'),
    nextButton: main.querySelector('[data-action="next-slide"]'),
  });

  document.getElementById('menGrid').innerHTML = menProducts.length
    ? renderProductCards(menProducts, 'men')
    : '<div class="empty-state" style="grid-column:1/-1;">No men\'s shoes available yet.</div>';

  document.getElementById('womenGrid').innerHTML = womenProducts.length
    ? renderProductCards(womenProducts, 'women')
    : '<div class="empty-state" style="grid-column:1/-1;">No women\'s shoes available yet.</div>';

  document.getElementById('kidsGrid').innerHTML = kidsProducts.length
    ? renderProductCards(kidsProducts, 'kids')
    : '<div class="empty-state" style="grid-column:1/-1;">No kids\' shoes available yet.</div>';
}

window.addEventListener('catalogUpdated', () => {
  const menGrid = document.getElementById('menGrid');
  if (menGrid) renderHome();
});

function renderProductCards(items, sectionKey = 'catalog') {
  return items.map((product) => productCardTemplate(product, sectionKey)).join('');
}

function productCardTemplate(product, sectionKey = 'catalog') {
  return `
    <article class="card" data-product-id="${product.id}">
      <div class="card-media">
        <img src="${product.image}" alt="${escapeHtml(product.name)}">
      </div>
      <div class="card-body">
        <div class="card-meta">
          <div>
            <h3 class="card-title">${escapeHtml(product.name)}</h3>
            <div class="muted">${escapeHtml(product.brand)} · ${escapeHtml(product.subcategory)}</div>
          </div>
          <div class="price">${money(product.price)}</div>
        </div>
        <div class="tag-row">
          ${(product.sizes || []).slice(0, 4).map((size) => `<span class="tag">${size}</span>`).join('')}
        </div>
        <div class="card-actions btn-row">
          <button class="btn btn-primary" data-action="add-to-cart" data-product-id="${product.id}">Add to Cart</button>
          <a class="btn btn-secondary" href="${pageLink('details', `?id=${encodeURIComponent(product.id)}`)}">View Details</a>
        </div>
      </div>
    </article>
  `;
}

function renderCategoryPage() {
  const titleMap = {
    men: 'Men Shoes',
    women: 'Women Shoes',
    kids: 'Kids Shoes',
  };

  const main = document.getElementById('mainContent');
  const categoryProducts = getProductsByCategory(appState.category);
  const subcategories = productSubcategories[appState.category] || [];

  main.innerHTML = `
    <section class="page-hero container">
      <div class="page-header">
        <div>
          <div class="eyebrow">
            ${escapeHtml(titleMap[appState.category] || 'Shoes')}
          </div>

          <h1 class="page-title">
            ${escapeHtml(titleMap[appState.category] || 'Category')}
          </h1>

          <p>
            ${escapeHtml(String(categoryProducts.length))} premium products curated for this category.
          </p>
        </div>
      </div>
      <div class="filter-card">
        <div class="filters">
          <input class="search" id="searchInput" type="search" placeholder="Search shoes, brands, or descriptions">
          <select class="select" id="priceFilter">
            <option value="all">Price: All</option>
            <option value="under2000">Under PKR 2,000</option>
            <option value="2000to3000">PKR 2,000 – 3,000</option>
            <option value="above3000">Above PKR 3,000</option>
          </select>
          <select class="select" id="sizeFilter">
            <option value="all">Size: All</option>
            ${
              [...new Set(
                categoryProducts.flatMap(
                  product => product.sizes || []
                )
              )]
              .sort((a,b)=>a-b)
              .map(size =>
                `<option value="${size}">${size}</option>`
              )
              .join('')
            }
          </select>
          <select class="select" id="brandFilter">
            <option value="all">Brand: All</option>
            ${getBrands().map((brand) => `<option value="${escapeHtml(brand)}">${escapeHtml(brand)}</option>`).join('')}
          </select>
          <select class="select" id="subcategoryFilter">
            <option value="all">Category: All</option>
            ${subcategories.map((sub) => `<option value="${escapeHtml(sub)}">${escapeHtml(sub)}</option>`).join('')}
          </select>
        </div>
        <div class="chips" id="subcategoryChips">
          <button class="chip active" data-subcategory="all">All</button>
          ${subcategories.map((sub) => `<button class="chip" data-subcategory="${escapeHtml(sub)}">${escapeHtml(sub)}</button>`).join('')}
        </div>
      </div>
    </section>

    <section class="section container">
      <div class="products-grid" id="categoryGrid"></div>
    </section>
  `;

  const search = main.querySelector('#searchInput');
  const price = main.querySelector('#priceFilter');
  const size = main.querySelector('#sizeFilter');
  const brand = main.querySelector('#brandFilter');
  const subcategory = main.querySelector('#subcategoryFilter');

  const filterProducts = (query, filters) => {
    const q = (query || '').trim().toLowerCase();

    return categoryProducts.filter((p) => {
      if (q) {
        const haystack = `${p.name} ${p.brand} ${p.description}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (filters.price === 'under2000' && !(p.price < 2000)) return false;
      if (filters.price === '2000to3000' && !(p.price >= 2000 && p.price <= 3000)) return false;
      if (filters.price === 'above3000' && !(p.price > 3000)) return false;

      if (filters.size !== 'all') {
        if (!(p.sizes || []).map(String).includes(String(filters.size))) return false;
      }

      if (filters.brand !== 'all' && p.brand !== filters.brand) return false;
      if (filters.subcategory !== 'all' && p.subcategory !== filters.subcategory) return false;

      return true;
    });
  };

  const renderGrid = () => {
    appState.filters.query = search.value.trim();
    appState.filters.price = price.value;
    appState.filters.size = size.value;
    appState.filters.brand = brand.value;
    appState.filters.subcategory = subcategory.value;

    const filtered = filterProducts(appState.filters.query, {
      price: appState.filters.price,
      size: appState.filters.size,
      brand: appState.filters.brand,
      subcategory: appState.filters.subcategory,
    });

    document.getElementById('categoryGrid').innerHTML = filtered.length
      ? renderProductCards(filtered, 'category')
      : '<div class="empty-state" style="grid-column:1/-1;">No products match the current filters.</div>';
  };

  [search, price, size, brand, subcategory].forEach((field) => field.addEventListener('input', renderGrid));
  [price, size, brand, subcategory].forEach((field) => field.addEventListener('change', renderGrid));

  main.querySelectorAll('[data-subcategory]').forEach((button) => {
    button.addEventListener('click', () => {
      const value = button.dataset.subcategory;
      subcategory.value = value;
      main.querySelectorAll('[data-subcategory]').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
      renderGrid();
    });
  });

  renderGrid();
}

function renderDetailsPage() {
  const product = getProductById(appState.productId) || getAllProducts()[0];
  if (!product) return;

  addRecentlyViewed(product.id);
  const related = getRelatedProducts(product.id, 4);
  const main = document.getElementById('mainContent');
  const sizes = product.sizes || [];
  const colors = product.colors || [];

  main.innerHTML = `
    <section class="page-hero container">
      <div class="detail-head">
        <div>
          <div class="eyebrow">Product Details</div>
          <h1 class="page-title">${escapeHtml(product.name)}</h1>
        </div>
        <p>${escapeHtml(product.brand)} · ${escapeHtml(product.categoryLabel)} · ${money(product.price)}</p>
      </div>
    </section>

    <section class="section container detail-grid grid-gap">
      <div class="gallery">
        <div class="gallery-main">
          <img id="detailMainImage" src="${product.gallery[0]}" alt="${escapeHtml(product.name)}">
        </div>
        <div class="gallery-thumbs" id="detailThumbs">
          ${product.gallery.map((src, index) => `
            <button class="thumb ${index === 0 ? 'active' : ''}" data-action="thumb-select" data-thumb-index="${index}" data-image="${src}">
              <img src="${src}" alt="${escapeHtml(product.name)} image ${index + 1}">
            </button>
          `).join('')}
        </div>
      </div>

      <div class="detail-card">
        <div class="detail-meta">
          <div>
            <div class="eyebrow">${escapeHtml(product.brand)}</div>
            <h2 class="detail-title" style="font-size: clamp(1.8rem, 3vw, 2.9rem);">${escapeHtml(product.name)}</h2>
          </div>
          <div class="detail-price">${money(product.price)}</div>
        </div>
        <p class="detail-description">${escapeHtml(product.description)}</p>

        <div class="two-up">
          <div class="section-card">
            <h3>Available Sizes</h3>
            <div class="pill-row" id="sizeOptions">
              ${sizes.map((size) => `<button class="pill ${size === sizes[0] ? 'active' : ''}" data-action="select-size" data-size="${size}">${size}</button>`).join('')}
            </div>
          </div>
          <div class="section-card">
            <h3>Available Colors</h3>
            <div class="pill-row" id="colorOptions">
              ${colors.map((color) => `<button class="pill ${color === colors[0] ? 'active' : ''}" data-action="select-color" data-color="${escapeHtml(color)}">${escapeHtml(color)}</button>`).join('')}
            </div>
          </div>
        </div>

        <div class="qty-row">
          <div class="qty-control">
            <button class="qty-btn" data-action="qty-minus">−</button>
            <span id="qtyValue">1</span>
            <button class="qty-btn" data-action="qty-plus">+</button>
          </div>
          <div class="muted">Select sizes, colors, and quantity before adding to cart.</div>
        </div>

        <div class="card-actions btn-row">
          <button class="btn btn-primary" id="detailAddToCart" data-product-id="${product.id}">Add to Cart</button>
          <button class="btn btn-secondary" id="detailBuyNow" data-product-id="${product.id}">Buy Now</button>
        </div>

        <div class="section-card">
          <strong>Related Products</strong>
          <div class="related-grid" id="relatedGrid" style="margin-top:12px;"></div>
        </div>
      </div>
    </section>
  `;

  document.getElementById('relatedGrid').innerHTML = renderProductCards(related, 'related');

  const qtyValue = document.getElementById('qtyValue');
  let quantity = 1;
  let selectedSize = sizes[0] || null;
  let selectedColor = colors[0] || null;

  main.querySelectorAll('[data-action="select-size"]').forEach((button) => {
    button.addEventListener('click', () => {
      selectedSize = button.dataset.size;
      main.querySelectorAll('[data-action="select-size"]').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
    });
  });

  main.querySelectorAll('[data-action="select-color"]').forEach((button) => {
    button.addEventListener('click', () => {
      selectedColor = button.dataset.color;
      main.querySelectorAll('[data-action="select-color"]').forEach((item) => item.classList.remove('active'));
      button.classList.add('active');
    });
  });

  main.querySelector('[data-action="qty-minus"]').addEventListener('click', () => {
    quantity = Math.max(1, quantity - 1);
    qtyValue.textContent = quantity;
  });

  main.querySelector('[data-action="qty-plus"]').addEventListener('click', () => {
    quantity += 1;
    qtyValue.textContent = quantity;
  });

  main.querySelectorAll('[data-action="thumb-select"]').forEach((button) => {
    button.addEventListener('click', () => {
      document.getElementById('detailMainImage').src = button.dataset.image;
      main.querySelectorAll('[data-action="thumb-select"]').forEach((thumb) => thumb.classList.remove('active'));
      button.classList.add('active');
    });
  });

  document.getElementById('detailAddToCart').addEventListener('click', () => {
    if (!requireLogin('Please login before adding products to your cart.', 'Sign in or register to complete your shopping flow.')) return;
    addToCart(product, quantity, selectedSize, selectedColor);
    toast('Product added to cart.', 'success');
    updateCartBadge();
  });

  document.getElementById('detailBuyNow').addEventListener('click', () => {
    if (!requireLogin('Please login before adding products to your cart.', 'Sign in or register to complete your shopping flow.')) return;
    addToCart(product, quantity, selectedSize, selectedColor);
    navigateTo('cart');
  });
}

function renderAuthPage() {
  const currentUser = getCurrentUser();
  const main = document.getElementById('mainContent');

  main.innerHTML = `
    <section class="page-hero container">
      <div>
        <div class="eyebrow">
          ${currentUser ? 'Dashboard' : appState.mode === 'register' ? 'Register' : 'Login'}
        </div>

        <h1 class="page-title">
          ${currentUser 
            ? `Welcome back, ${escapeHtml(currentUser.fullName)}` 
            : appState.mode === 'register' 
              ? 'Create your Urban steps account' 
              : 'Login to Urban steps'}
        </h1>

        ${currentUser ? '' : '<p>Professional validation, clear errors, and a streamlined sign-in experience.</p>'}
      </div>
    </section>

    <section class="section container grid-gap" style="${currentUser ? 'display:block;' : 'display:grid; grid-template-columns:1fr 1fr;'}">
      <div class="${currentUser ? '' : 'auth-card'}" id="authCard">
        <div id="dashboardPanel" class="section-card" style="display:${currentUser ? 'block' : 'none'}; margin-bottom:20px;">
        <div class="dashboard-profile">
          <div>
            <div class="eyebrow">User Dashboard</div>
            <h2 class="summary-title">${currentUser ? escapeHtml(currentUser.fullName) : ''}</h2>
            <div class="muted">${currentUser ? escapeHtml(currentUser.email) : ''}</div>
          </div>
          <div class="brand-mark" style="width:72px;height:72px;border-radius:24px;">👤</div>
        </div>

        <div class="two-up" style="margin-top:16px;">
          <div class="section-card">
            <strong>Order History</strong>
            <div class="muted" id="orderHistorySummary">Loading…</div>
          </div>
          <div class="section-card">
            <strong>Delivery Address</strong>
            <div class="muted" id="addressDisplay">Loading…</div>
          </div>
        </div>

        <div class="section-card" style="margin-top:16px;" id="addressFormCard">
          <strong>Edit Delivery Address</strong>
          <form id="addressForm" class="form-grid" style="margin-top:12px;">
            <label>Street Address<input class="field" id="addrStreet" type="text" placeholder="House no, street, area"></label>
            <label>City<input class="field" id="addrCity" type="text" placeholder="City (e.g. Karachi)"></label>
            <label>Province<input class="field" id="addrProvince" type="text" placeholder="Province (e.g. Sindh)"></label>
            <label>Postal Code<input class="field" id="addrPostal" type="text" placeholder="Postal code"></label>
            <button class="btn btn-primary" type="submit" id="addrSaveBtn">Save Address</button>
            <div class="error-text" id="addrError" aria-live="polite"></div>
          </form>
        </div>

        <div class="btn-row" style="margin-top:16px;">
          <button class="btn btn-secondary" data-action="logout">Logout</button>
          ${currentUser?.isAdmin ? `<a class="btn btn-secondary" href="${pageLink('admin')}">Open Admin Panel</a>` : ''}
        </div>
      </div>

        <form id="authForm" class="form-grid" style="display:${currentUser ? 'none' : 'grid'};">
          ${appState.mode === 'register'
            ? `
              <label>Full Name<input class="field" name="fullName" type="text" placeholder="Full name"></label>
              <label>Email<input class="field" name="email" type="email" placeholder="Email address"></label>
              <label>Phone Number<input class="field" name="phone" type="tel" placeholder="Phone number"></label>
              <label>Password<input class="field" name="password" type="password" placeholder="Create a strong password"></label>
              <label>Confirm Password<input class="field" name="confirmPassword" type="password" placeholder="Confirm password"></label>
              <div id="otpBox" style="display:none;">
                  <label>
                  Enter OTP
                    <input 
                    class="field"
                    name="otp"
                    id="registerOtp"
                    type="text"
                    placeholder="Enter 6 digit OTP">
                  </label>
                  <p id="otpMessage" 
                  style="color:green;margin-top:10px;">
                  </p>
              </div>
              <div class="eyebrow" style="margin-top:8px;">Delivery Address</div>
              <label>Street Address<input class="field" name="street" type="text" placeholder="House no, street, area"></label>
              <label>City<input class="field" name="city" type="text" placeholder="City (e.g. Karachi)"></label>
              <label>Province<input class="field" name="province" type="text" placeholder="Province (e.g. Sindh)"></label>
              <label>Postal Code<input class="field" name="postal_code" type="text" placeholder="Postal code"></label>
            `
            : `
              <label>Email<input class="field" name="email" type="email" placeholder="Email address"></label>
              <label>Password<input class="field" name="password" type="password" placeholder="Password"></label>
            `}
          <div class="switch-row">
            <label class="switch"><input type="checkbox" name="remember" checked> Remember me</label>
            <a href="${appState.mode === 'register' ? pageLink('login') : pageLink('register')}">${appState.mode === 'register' ? 'Already have an account?' : 'Need an account?'}</a>
          </div>
          <button class="btn btn-primary" type="submit" id="authSubmitBtn">
            ${appState.mode === 'register' ? 'Send OTP' : 'Login'}
          </button>
          <div class="error-text" id="formErrors" aria-live="polite"></div>
        </form>
      </div>

      <div class="info-card" id="infoCard" style="display:${currentUser ? 'none' : 'block'};">
        <h2 class="summary-title">Why sign in?</h2>
        <p class="summary-copy">Accounts unlock cart protection and the user dashboard.</p>
        <div class="section-card" style="margin-top:16px;">
          <strong>Validation Rules</strong>
          <ul class="muted">
            <li>Invalid email is blocked.</li>
            <li>Weak passwords are rejected.</li>
            <li>Empty fields show errors.</li>
          </ul>
        </div>
      </div>
    </section>
  `;

  if (currentUser) {
    loadOrderHistorySummary('orderHistorySummary');
    loadAddress();
  }

  setupAddressForm();

  const form = document.getElementById('authForm');
  const errorsEl = document.getElementById('formErrors');
  const submitBtn = document.getElementById('authSubmitBtn');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorsEl.innerHTML = '';

    const formData = Object.fromEntries(new FormData(form).entries());
    const remember = formData.remember === 'on';

    if (appState.mode === 'register') {
      const otpBox = document.getElementById("otpBox");
      const otpInput = document.getElementById("registerOtp");
      const otpMessage = document.getElementById("otpMessage");
      // first click = send OTP
      if(otpBox.style.display === "none"){
        submitBtn.disabled = true;
        submitBtn.textContent = "Sending OTP...";
      try{
        const response = await fetch(
          `${API_BASE_URL}/send-register-otp`,
          {
            method:"POST",
            headers:{
            "Content-Type":"application/json"
          },
          body:JSON.stringify({
            name:formData.fullName,
            email:formData.email,
            phone:formData.phone,
            password:formData.password,
            street:formData.street,
            city:formData.city,
            province:formData.province,
            postal_code:formData.postal_code
          })
        });
        const data = await response.json();
        if(!response.ok){
          toast(data.detail,"error");
          return;
        }
        // show otp field
        otpBox.style.display="block";
        otpMessage.textContent =
        "OTP sent to your Gmail. Please check your inbox and enter the code.";
        submitBtn.textContent="Verify OTP";
      }
      catch(err){
        toast(
          "Could not send OTP",
          "error"
        );
      }
      finally{
        submitBtn.disabled=false;
      }
        return;
    }
      // second click = verify otp
      submitBtn.disabled = true;
      submitBtn.textContent = "Verifying...";
      try {
        const verifyResponse = await fetch(
          `${API_BASE_URL}/verify-register-otp`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: formData.email,
              otp: otpInput.value
            })
          }
        );
        const verifyData = await verifyResponse.json();

        if (!verifyResponse.ok) {
          toast(verifyData.detail || "Invalid OTP", "error");
          return;
        }

        // OTP confirmed — now actually create the account.
        // Calling /signup directly here (instead of going through
        // registerUser()) so any backend error is visible instead
        // of being swallowed by a generic catch block.
        submitBtn.textContent = "Creating account...";

        const signupResponse = await fetch(`${API_BASE_URL}/signup`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.fullName,
            email: formData.email,
            phone: formData.phone,
            password: formData.password,
            street: formData.street,
            city: formData.city,
            province: formData.province,
            postal_code: formData.postal_code
          })
        });

        const signupData = await signupResponse.json();

        if (!signupResponse.ok) {
          console.error("Signup failed:", signupData);
          toast(signupData.detail || "Account creation failed", "error");
          return;
        }

        // Store the token the same way registerUser()/loginUser() do,
        // so the user lands logged in if "remember" was checked.
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem('solesphere.authToken', signupData.access_token);

        toast(
          "Email verified! Account created successfully.",
          "success"
        );
        setTimeout(() => {
          navigateTo("login");
        }, 1200);
      }
      catch (err) {
        console.error("Register/verify error:", err);
        toast(
          "Something went wrong during verification. Check console for details.",
          "error"
        );
      }
      finally {
        submitBtn.disabled = false;
        submitBtn.textContent = "Verify OTP";
      }
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Logging in…';

    const result = await loginUser({ ...formData, remember });

    submitBtn.disabled = false;
    submitBtn.textContent = 'Login';

    if (!result.ok) {
      if (result.errors) {
        errorsEl.innerHTML = Object.values(result.errors).map((msg) => `<div>${escapeHtml(msg)}</div>`).join('');
      } else {
        errorsEl.textContent = result.message;
      }
      return;
    }

    if (result.isAdmin) {
      toast('Welcome back, Administrator! Opening control panel…', 'success');
      window.setTimeout(() => navigateTo('admin'), 900);
      return;
    }

    toast('Welcome back to Urban steps.', 'success');

    const user = getCurrentUser();
    if (user) {
      const heroEyebrow = main.querySelector('.eyebrow');
      const heroTitle = main.querySelector('.page-title');
      const heroSubtitle = main.querySelector('.auth-head > p');
      if (heroEyebrow) heroEyebrow.textContent = 'Dashboard';
      if (heroTitle) heroTitle.textContent = `Welcome back, ${user.fullName}`;
      if (heroSubtitle) heroSubtitle.remove();

      const panel = document.getElementById('dashboardPanel');
      panel.querySelector('.summary-title').textContent = user.fullName;
      panel.querySelector('.muted').textContent = user.email;
      panel.style.display = 'block';

      const section = panel.closest('section');
      if (section) section.style.display = 'block';
      document.getElementById('authCard').className = '';

      loadOrderHistorySummary('orderHistorySummary');
      loadAddress();
    }
    form.style.display = 'none';
    document.getElementById('infoCard').style.display = 'none';
    updateCartBadge();
    updateLogoutButton();
  });
}

async function loadAddress() {
  const token = localStorage.getItem('solesphere.authToken')
             || sessionStorage.getItem('solesphere.authToken');

  if (!token) return;

  try {
    const res = await fetch('http://127.0.0.1:8000/me', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!res.ok) return;

    const user = await res.json();

    const display = document.getElementById('addressDisplay');

    const hasAddress =
      user.street &&
      user.city &&
      user.province &&
      user.postal_code;


    if (display) {
      display.textContent = hasAddress
        ? `${user.street}, ${user.city}, ${user.province} ${user.postal_code}`
        : 'No address saved yet.';
    }


    if (user.street)
      document.getElementById('addrStreet').value = user.street;

    if (user.city)
      document.getElementById('addrCity').value = user.city;

    if (user.province)
      document.getElementById('addrProvince').value = user.province;

    if (user.postal_code)
      document.getElementById('addrPostal').value = user.postal_code;


  } catch (err) {
    console.error('Could not load address', err);
  }
}



function setupAddressForm() {

  const addressForm = document.getElementById('addressForm');

  if (!addressForm) return;


  addressForm.addEventListener('submit', async (event) => {

    event.preventDefault();


    const token = localStorage.getItem('solesphere.authToken')
               || sessionStorage.getItem('solesphere.authToken');


    const saveBtn = document.getElementById('addrSaveBtn');
    const errEl = document.getElementById('addrError');


    errEl.textContent = '';

    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving…';



    const payload = {

      street: document.getElementById('addrStreet').value.trim() || null,

      city: document.getElementById('addrCity').value.trim() || null,

      province: document.getElementById('addrProvince').value.trim() || null,

      postal_code: document.getElementById('addrPostal').value.trim() || null,

    };



    if (
      !payload.street ||
      !payload.city ||
      !payload.province ||
      !payload.postal_code
    ) {

      errEl.textContent = 'Please fill in all address fields.';

      saveBtn.disabled = false;
      saveBtn.textContent = 'Save Address';

      return;
    }



    try {

      const res = await fetch('http://127.0.0.1:8000/me/address', {

        method: 'PUT',

        headers: {

          'Content-Type': 'application/json',

          'Authorization': `Bearer ${token}`,

        },


        body: JSON.stringify(payload),

      });



      if (!res.ok) {

        const err = await res.json();

        errEl.textContent =
          err.detail || 'Failed to save address.';

        return;

      }



      const display =
        document.getElementById('addressDisplay');


      if (display) {

        display.textContent =
          `${payload.street}, ${payload.city}, ${payload.province} ${payload.postal_code}`;

      }


      toast('Address saved successfully.', 'success');


    } catch {

      errEl.textContent =
        'Could not reach the server.';


    } finally {

      saveBtn.disabled = false;

      saveBtn.textContent = 'Save Address';

    }


  });


}

function renderCartPage() {
  const main = document.getElementById('mainContent');
  const cart = getCart();
  const subtotal = getCartSubtotal(getProductById);

  main.innerHTML = `
    <section class="page-hero container">
      <div class="cart-header">
        <div>
          <div class="eyebrow">Cart</div>
          <h1 class="page-title">Your Shopping Bag</h1>

          <p>Adjust quantities, remove items, and review your total before checkout.</p>
        </div>
    </section>

    <section class="section container cart-grid grid-gap">
      <div class="table-card" id="cartList"></div>
      <div class="summary-card">
        <h2 class="summary-title">Order Summary</h2>
        <div class="section-card" style="margin-top:16px;">
          <strong>Items</strong>
          <div class="muted" id="cartCountText">${getCartCount()} item(s)</div>
        </div>
        <div class="section-card">
          <strong>Subtotal</strong>
          <div class="summary-price" id="subtotalText">${money(subtotal)}</div>
        </div>
        <div class="section-card">
          <strong>Total Amount</strong>
          <div class="summary-price" id="totalText">${money(subtotal)}</div>
        </div>
        <button class="btn btn-primary" data-action="checkout">Proceed to Checkout</button>
        <div class="section-card" style="margin-top:16px;">
          <strong>Order History</strong>
          <div class="muted" id="orderHistoryText">Loading…</div>
        </div>
      </div>
    </section>
  `;

  loadOrderHistorySummary('orderHistoryText');

  const list = document.getElementById('cartList');
  list.innerHTML = cart.length
    ? cart.map((item) => {
        const product = getProductById(item.productId);
        if (!product) return '';
        return `
          <div class="cart-item" data-cart-item-id="${item.id}">
            <img src="${product.image}" alt="${escapeHtml(product.name)}">
            <div>
              <h3 class="card-title">${escapeHtml(product.name)}</h3>
              <div class="muted">${escapeHtml(product.brand)} · Size ${item.size || 'Any'} · ${item.color || 'Any'}</div>
              <div class="muted">${money(product.price)} each</div>
            </div>
            <div class="cart-actions inline-row">
              <div class="qty-control">
                <button class="qty-btn" data-action="cart-dec" data-cart-item-id="${item.id}">−</button>
                <span>${item.quantity}</span>
                <button class="qty-btn" data-action="cart-inc" data-cart-item-id="${item.id}">+</button>
              </div>
              <button class="btn btn-secondary" data-action="cart-remove" data-cart-item-id="${item.id}">Remove</button>
            </div>
          </div>
        `;
      }).join('')
    : '<div class="empty-state">Your cart is empty.</div>';
}

async function loadOrderHistorySummary(elementId) {
  const el = document.getElementById(elementId);
  if (!el) return;

  const token = getAuthToken();

  if (!token) {
    el.textContent = 'No orders yet';
    return;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/orders/my`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });


    if (!res.ok) {
      el.textContent = 'Could not load orders';
      return;
    }


    const orders = await res.json();


    if (!orders.length) {
      el.innerHTML = "No orders yet";
      return;
    }


    el.innerHTML = orders.map(order => {

      const created = new Date(order.created_at);

      const now = new Date();

      const hours =
        (now - created) / (1000 * 60 * 60);


      const canCancel =
        hours <= 24 &&
        order.status !== "cancelled";


      return `
        <div class="section-card" style="margin-top:12px;">

          <strong>
            Order #${order.id}
          </strong>


          <div class="muted">
            Total: ${money(order.total)}
          </div>


          <div class="muted">
            Status: ${order.status}
          </div>


          ${
            canCancel
            ?
            `
            <button 
              class="btn btn-danger"
              data-action="cancel-order"
              data-order-id="${order.id}">
              Cancel Order
            </button>
            `
            :
            ''
          }


        </div>
      `;

    }).join('');



  } catch(err){

    console.error(err);

    el.textContent =
      "Could not load orders";

  }
}

function renderPage() {
  showLoading();

  if (appState.page === 'home') {
    renderHome();
  } else if (appState.page === 'men' || appState.page === 'women' || appState.page === 'kids') {
    appState.category = appState.page;
    renderCategoryPage();
  } else if (appState.page === 'cart') {
    renderCartPage();
  } else if (appState.page === 'details') {
    renderDetailsPage();
  } else if (appState.page === 'register') {
    appState.mode = 'register';
    renderAuthPage();
  } else {
    appState.mode = 'login';
    renderAuthPage();
  }

  hideLoading();
  updateCartBadge();
  updateLogoutButton();
}

function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  if (badge) badge.textContent = String(getCartCount());
}

function navigateTo(page, params = '') {
  window.location.href = `${pageRoutes[page]}${params}`;
}

function renderPromptIfNeeded() {
  if (isLoggedIn() || appState.guestPromptShown) return;
  appState.guestPromptShown = true;
  sessionStorage.setItem('Urban steps.guestPromptShown', '1');
  window.setTimeout(() => {
    if (!isLoggedIn()) {
      openPrompt(
        'Please login to access all features of Urban steps.',
        'Login or register to unlock cart and dashboard features.'
      );
    }
  }, 4500);
}

function syncTheme() {
  const saved = localStorage.getItem('Urban steps.theme') || 'dark';
  document.documentElement.dataset.theme = saved;
  document.body.dataset.theme = saved;
}

function attachGlobalEvents() {
  document.addEventListener('click', async (event) => {
    const actionTarget = event.target.closest('[data-action]');
    if (!actionTarget) return;

    const action = actionTarget.dataset.action;

    if (action === 'open-menu') setActiveMenuState(true);
    if (action === 'close-menu') { setActiveMenuState(false); closePrompt(); }
    if (action === 'close-prompt') closePrompt();

    if (action === 'theme-toggle') {
      const current = document.documentElement.dataset.theme || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      document.body.dataset.theme = next;
      localStorage.setItem('Urban steps.theme', next);
      toast(`Theme switched to ${next}.`);
    }

    if (action === 'prev-slide' && appState.heroApi) {
      appState.heroApi.goTo(appState.activeSlide - 1);
      appState.activeSlide = (appState.activeSlide - 1 + heroSlides.length) % heroSlides.length;
    }

    if (action === 'next-slide' && appState.heroApi) {
      appState.heroApi.goTo(appState.activeSlide + 1);
      appState.activeSlide = (appState.activeSlide + 1) % heroSlides.length;
    }

    if (action === 'add-to-cart') {
      const product = getProductById(actionTarget.dataset.productId);
      if (!product) return;
      if (!requireLogin('Please login before adding products to your cart.', 'Sign in or register to continue shopping.')) return;
      addToCart(product, 1, product.sizes?.[0] || null, product.colors?.[0] || null);
      updateCartBadge();
      toast('Product added to cart.', 'success');
    }

    if (action === 'buy-now') {
      const product = getProductById(actionTarget.dataset.productId);
      if (!product) return;
      if (!requireLogin('Please login before adding products to your cart.', 'Sign in or register to continue shopping.')) return;
      addToCart(product, 1, product.sizes?.[0] || null, product.colors?.[0] || null);
      navigateTo('cart');
    }

    if (action === 'cart-remove') {
      removeFromCart(actionTarget.dataset.cartItemId);
      renderPage();
      updateCartBadge();
      toast('Removed from cart.');
    }

    if (action === 'cart-inc') {
      updateCartQuantity(actionTarget.dataset.cartItemId, 1);
      renderPage();
      updateCartBadge();
    }

    if (action === 'cart-dec') {
      updateCartQuantity(actionTarget.dataset.cartItemId, -1);
      renderPage();
      updateCartBadge();
    }

    if (action === 'logout') {
      logoutUser();
      toast('You have been logged out.');
      navigateTo('login');
    }

    if (action === 'cancel-order') {
      const orderId = actionTarget.dataset.orderId;
      const token = getAuthToken();
      if (!token) {
        toast("Session expired. Login again.");
        return;
      }
      try {
        const res = await fetch(
          `${API_BASE_URL}/orders/${orderId}/cancel`,
          {
            method:"PUT",
            headers:{
              "Authorization":
              `Bearer ${token}`
            }
          }
        );
        const data = await res.json();
        if(!res.ok){
          toast(data.detail || "Cannot cancel order","error");
          return;
        }
        toast(
          "Order cancelled successfully",
          "success"
        );
        loadOrderHistorySummary('orderHistorySummary');
        loadOrderHistorySummary('orderHistoryText');
      }
      catch(err){
        console.error(err);
        toast(
          "Server error",
          "error"
        );
      }
    }

    // Checkout now only opens the payment-method modal.
    // The actual order submission happens in confirmCheckout.onclick below,
    // so there is exactly one place that POSTs to /orders.
    if (action === 'checkout') {
      if (!requireLogin(
        'Please login before placing an order.',
        'Sign in or register to complete checkout.'
      )) return;

      const cart = getCart();
      if (!cart.length) {
        toast('Your cart is empty.', 'error');
        return;
      }

      const checkoutModal = document.getElementById('checkoutModal');
      const total = getCartSubtotal(getProductById) + 200;

      document.getElementById('checkoutTotal').innerHTML =
        `Total Payable: <strong>PKR ${total}</strong>`;

      checkoutModal.classList.add('active');
    }
  });

  const checkoutModal = document.getElementById('checkoutModal');
  const confirmCheckout = document.getElementById('confirmCheckout');
  const closeCheckout = document.getElementById('closeCheckout');

  if (closeCheckout) {
    closeCheckout.onclick = () => {
      checkoutModal.classList.remove('active');
    };
  }

  if (confirmCheckout) {
    confirmCheckout.onclick = async () => {
      const payment = document.querySelector('input[name="payment"]:checked');

      if (!payment) {
        toast('Please select payment method', 'error');
        return;
      }

      if (payment.value === 'online') {
        toast('Online payment is coming soon', 'error');
        return;
      }

      // COD
      const COD_CHARGE = 200;
      const cart = getCart();

      if (!cart.length) {
        toast('Cart is empty', 'error');
        return;
      }

      const total = getCartSubtotal(getProductById) + COD_CHARGE;
      const token = getAuthToken();

      if (!token) {
        toast('Session expired. Please login again.', 'error');
        return;
      }

      const orderPayload = {
        total,
        payment_method: 'cod',
        items: cart.map((item) => {
          const product = getProductById(item.productId);
          return {
            product_id: Number(item.productId),
            quantity: item.quantity,
            size: item.size ? String(item.size) : null,
            color: item.color || null,
            price_at_purchase: product ? product.price : 0,
          };
        }),
      };

      try {
        const res = await fetch(`${API_BASE_URL}/orders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify(orderPayload),
        });

        if (!res.ok) {
          const err = await res.json();
          toast(err.detail || 'Checkout failed', 'error');
          return;
        }

        clearCart();
        updateCartBadge();
        checkoutModal.classList.remove('active');
        toast(`Order placed. Pay PKR ${total} on delivery`, 'success');
        renderPage();
      } catch (err) {
        toast('Checkout failed', 'error');
      }
    };
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      logoutUser();
      toast('You have been logged out.');
      updateLogoutButton();
      navigateTo('login');
    });
  }

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (form.id === 'newsletterForm') {
      event.preventDefault();
      const email = form.email.value.trim();
      if (!isValidEmail(email)) {
        toast('Please enter a valid newsletter email.', 'error');
        return;
      }
      form.reset();
      toast('Newsletter subscription saved.', 'success');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      setActiveMenuState(false);
      closePrompt();
    }
  });
}

function bootstrap() {
  const app = document.getElementById('app');
  app.innerHTML = shellTemplate();
  syncTheme();
  attachGlobalEvents();
  renderPage();
  renderPromptIfNeeded();
  updateLogoutButton();

  window.addEventListener('products:updated', () => {
    renderPage();
  }, { once: true });
}

bootstrap();