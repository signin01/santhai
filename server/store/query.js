// Helpers that turn the shop's search box and filters into a MongoDB-style query.
// The same query object runs on MongoDB Atlas and on the local file fallback, so the shop behaves the same either way.

export const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function tokens(q = '') {
  return String(q)
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .filter(Boolean)
    .slice(0, 6);
}

export function buildFilter({ q, department, category, brand, min, max, rating, deal, inStock } = {}) {
  const filter = {};
  const and = [];
  if (department) filter.department = department;
  if (category) filter.category = category;
  if (brand && brand.length) filter.brand = { $in: [].concat(brand) };
  if (min != null || max != null) {
    filter.price = {};
    if (min != null) filter.price.$gte = min;
    if (max != null) filter.price.$lte = max;
  }
  if (rating) filter.rating = { $gte: rating };
  if (deal) filter.deal = true;
  if (inStock) filter.stock = { $gt: 0 };
  for (const t of tokens(q)) {
    const rx = { $regex: escapeRegex(t), $options: 'i' };
    and.push({ $or: [{ name: rx }, { brand: rx }, { category: rx }, { departmentName: rx }, { tags: rx }] });
  }
  if (and.length) filter.$and = and;
  return filter;
}

// "slug" at the end keeps the order steady from page to page.
export const SORTS = {
  relevance: { popularity: -1, slug: 1 },
  popular: { popularity: -1, slug: 1 },
  'price-asc': { price: 1, slug: 1 },
  'price-desc': { price: -1, slug: 1 },
  rating: { rating: -1, ratingCount: -1, slug: 1 },
  discount: { discountPct: -1, slug: 1 },
  newest: { createdAt: -1, slug: 1 },
};

export function facetsFrom(docs) {
  const brands = new Map();
  const categories = new Map();
  let min = Infinity;
  let max = 0;
  for (const d of docs) {
    brands.set(d.brand, (brands.get(d.brand) ?? 0) + 1);
    categories.set(d.category, (categories.get(d.category) ?? 0) + 1);
    if (d.price < min) min = d.price;
    if (d.price > max) max = d.price;
  }
  const list = (m) => [...m.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return {
    brands: list(brands),
    categories: list(categories),
    price: docs.length ? { min: Math.floor(min / 100) * 100, max: Math.ceil(max / 100) * 100 } : { min: 0, max: 0 },
  };
}

export function publicProduct(doc) {
  if (!doc) return null;
  const { _id, __v, ...rest } = doc;
  return {
    id: String(_id),
    ...rest,
    createdAt: rest.createdAt instanceof Date ? rest.createdAt.toISOString() : rest.createdAt,
  };
}

export const money = (n) => Math.round(n * 100) / 100;
export const DELIVERY_FREE_ABOVE = 499;
export const DELIVERY_FEE = 40;
