const API_URL = 'http://127.0.0.1:8000';

/* ─────────────────────────────
   IMAGE DATA (FALLBACK ONLY)
───────────────────────────── */

const imageSources = [
  'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?auto=format&fit=crop&w=1400&q=80',
  'https://images.unsplash.com/photo-1491553895911-0055eca6402d?auto=format&fit=crop&w=1400&q=80',
];

const categoryLabels = {
  men: 'Men',
  women: 'Women',
  kids: 'Kids'
};

/* ─────────────────────────────
   PRODUCT STORE
───────────────────────────── */

let products = [];

/* ─────────────────────────────
   HELPERS
───────────────────────────── */

function gallery(index = 0) {
  const start = index % imageSources.length;
  return [0, 1, 2, 3].map(
    i => imageSources[(start + i) % imageSources.length]
  );
}

function normalizeProduct(p, index = 0) {
  const category = p.category || 'men';

  const colors = Array.isArray(p.colors)
    ? p.colors
    : (p.colors ? String(p.colors).split(',').map(c => c.trim()).filter(Boolean) : []);

  const sizes = Array.isArray(p.sizes)
    ? p.sizes
    : (p.sizes ? String(p.sizes).split(',').map(s => s.trim()).filter(Boolean) : []);

  // backend now sends gallery as a ready-made array.
  // fall back to building it from image_url if not present (old rows).
  const galleryRaw = Array.isArray(p.gallery) && p.gallery.length
    ? p.gallery
    : (p.image_url ? [p.image_url] : gallery(index));

  return {
    id: p.id ?? `${category}-${p.name}`,
    category,
    categoryLabel: categoryLabels[category] || category,
    subcategory: p.subcategory || 'General',
    name: p.name,
    brand: p.brand || 'Unknown',
    price: p.price || 0,
    description: p.description || '',
    sizes,
    colors,
    featured: !!p.featured,
    bestSeller: !!(p.bestSeller ?? p.best_seller),
    trending: !!p.trending,
    newArrival: !!(p.newArrival ?? p.new_arrival),
    stock: p.stock ?? 'In Stock',
    material: p.material || '',
    images: galleryRaw,    // full gallery array
    specs: {
      model: p.model || '',
      fit: p.fit || '',
      cushioning: p.cushioning || ''
    }
  };
}

function enrich(p, i) {
  return {
    ...p,
    image: p.images[0],
    gallery: p.images,
    slug: p.id,
    rank: i + 1
  };
}

/* ─────────────────────────────
   LOAD FROM BACKEND
───────────────────────────── */

async function loadLiveCatalog() {
  try {
    const res = await fetch(`${API_URL}/products`);
    if (!res.ok) throw new Error("API failed");

    const data = await res.json();
    if (!Array.isArray(data)) throw new Error("Invalid data");

    products = data.map(normalizeProduct);

    window.dispatchEvent(new CustomEvent('products:updated', {
      detail: products
    }));

  } catch (err) {
    console.warn("⚠ Backend not available → using empty fallback");
    products = [];
  }
}

loadLiveCatalog();

/* ─────────────────────────────
   SAFE FILTER CORE
───────────────────────────── */

const filter = (fn) => products.filter(fn);

/* ─────────────────────────────
   PUBLIC API (FRONTEND USE)
───────────────────────────── */

export const getAllProducts = () => products.map(enrich);

export const getBestSellers = () => {
  const flagged = filter(p => p.bestSeller).map(enrich);
  return flagged.length ? flagged : getAllProducts().slice(0, 8);
};

export const getTrendingProducts = () => {
  const flagged = filter(p => p.trending).map(enrich);
  return flagged.length ? flagged : getAllProducts().slice(0, 8);
};

export const getFeaturedProducts = () => {
  const flagged = filter(p => p.featured).map(enrich);
  return flagged.length ? flagged : getAllProducts().slice(0, 8);
};

export const getNewArrivals = () => {
  const flagged = filter(p => p.newArrival).map(enrich);
  return flagged.length ? flagged : getAllProducts().slice(0, 8);
};

export const getBrands = () =>
  [...new Set(products.map(p => p.brand))];

// Fixed: was returning raw (un-enriched) product, so product.image and
// product.gallery were undefined on the detail page. Now returns enriched.
export const getProductById = (id) => {
  const index = products.findIndex(p => String(p.id) === String(id));
  if (index === -1) return null;
  return enrich(products[index], index);
};

export const getProductsByCategory = (category) =>
  products.filter(p => p.category === category).map(enrich);

export const getRelatedProducts = (id, limit = 4) => {
  const cur = products.find(p => String(p.id) === String(id));
  if (!cur) return [];

  return products
    .filter(p =>
      String(p.id) !== String(id) &&
      (p.category === cur.category || p.brand === cur.brand)
    )
    .slice(0, limit)
    .map(enrich);
};

// Plain object with getters so main.js can access
// productSubcategories[appState.category] correctly.
export const productSubcategories = {
  get men() {
    return [...new Set(products.filter(p => p.category === 'men').map(p => p.subcategory))];
  },
  get women() {
    return [...new Set(products.filter(p => p.category === 'women').map(p => p.subcategory))];
  },
  get kids() {
    return [...new Set(products.filter(p => p.category === 'kids').map(p => p.subcategory))];
  }
};

export function searchProducts(query = '', filters = {}) {
  const q = query.toLowerCase();

  return products
    .filter(p => {
      // size filter: sizes array may contain strings ("7","8") or numbers (7,8)
      // so compare as strings to avoid type mismatch
      const sizeMatch = !filters.size || filters.size === 'all'
        ? true
        : p.sizes.map(String).includes(String(filters.size));

      return (
        (!q ||
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q)) &&

        (!filters.category || p.category === filters.category) &&
        (!filters.brand || filters.brand === 'all' || p.brand === filters.brand) &&
        sizeMatch &&
        (!filters.subcategory || filters.subcategory === 'all' || p.subcategory === filters.subcategory) &&

        (!filters.price ||
          (filters.price === 'under100' && p.price < 100) ||
          (filters.price === '100to150' && p.price >= 100 && p.price <= 150) ||
          (filters.price === 'above150' && p.price > 150))
      );
    })
    .map(enrich);
}