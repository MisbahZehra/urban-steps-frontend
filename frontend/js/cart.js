const STORAGE_KEYS = {
  wishlist: 'urbansteps.wishlist',
  orders: 'urbansteps.orders',
  recentlyViewed: 'urbansteps.recentlyViewed',
};

// Returns a cart key scoped to the logged-in user's email.
// Falls back to a guest key so unauthenticated browsing still works.
function getCartKey() {
  try {
    const user = JSON.parse(localStorage.getItem('urbansteps.currentUser'));
    if (user && user.email) {
      return `urbansteps.cart.${user.email}`;
    }
  } catch {
    // malformed storage — fall through to guest key
  }
  return 'urbansteps.guest.cart';
}

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getCart() {
  return readJson(getCartKey(), []);
}

export function saveCart(cart) {
  writeJson(getCartKey(), cart);
}

export function addToCart(product, quantity = 1, selectedSize = null, selectedColor = null) {
  const cart = getCart();
  const existing = cart.find(
    (item) =>
      item.productId === product.id &&
      item.size === selectedSize &&
      item.color === selectedColor
  );

  if (existing) {
    existing.quantity += quantity;
  } else {
    cart.push({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      productId: product.id,
      quantity,
      size: selectedSize,
      color: selectedColor,
      unitPrice: product.price,
    });
  }

  saveCart(cart);
  return cart;
}

export function removeFromCart(cartItemId) {
  const cart = getCart().filter((item) => item.id !== cartItemId);
  saveCart(cart);
  return cart;
}

export function updateCartQuantity(cartItemId, delta) {
  const cart = getCart();
  const item = cart.find((entry) => entry.id === cartItemId);
  if (!item) return cart;

  item.quantity += delta;
  if (item.quantity <= 0) {
    const next = cart.filter((entry) => entry.id !== cartItemId);
    saveCart(next);
    return next;
  }

  saveCart(cart);
  return cart;
}

export function clearCart() {
  localStorage.removeItem(getCartKey());
}

export function getCartCount() {
  return getCart().reduce((total, item) => total + item.quantity, 0);
}

export function getCartSubtotal(productLookup) {
  return getCart().reduce((total, item) => {
    const product = productLookup(item.productId);
    return total + (product ? product.price * item.quantity : 0);
  }, 0);
}

export function saveOrder(order) {
  const orders = getOrders();
  orders.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    createdAt: new Date().toISOString(),
    ...order,
  });
  writeJson(STORAGE_KEYS.orders, orders.slice(0, 20));
}

export function getOrders() {
  return readJson(STORAGE_KEYS.orders, []);
}

export function getWishlist() {
  return readJson(STORAGE_KEYS.wishlist, []);
}

export function isWishlisted(productId) {
  return getWishlist().includes(productId);
}

export function toggleWishlist(productId) {
  const wishlist = getWishlist();
  const index = wishlist.indexOf(productId);

  if (index >= 0) {
    wishlist.splice(index, 1);
  } else {
    wishlist.push(productId);
  }

  writeJson(STORAGE_KEYS.wishlist, wishlist);
  return wishlist;
}

export function removeFromWishlist(productId) {
  const wishlist = getWishlist().filter((item) => item !== productId);
  writeJson(STORAGE_KEYS.wishlist, wishlist);
  return wishlist;
}

export function getRecentlyViewed() {
  return readJson(STORAGE_KEYS.recentlyViewed, []);
}

export function setRecentlyViewed(productIds) {
  writeJson(STORAGE_KEYS.recentlyViewed, productIds.slice(0, 12));
}

export function addRecentlyViewed(productId) {
  const ids = getRecentlyViewed().filter((item) => item !== productId);
  ids.unshift(productId);
  setRecentlyViewed(ids);
  return ids;
}