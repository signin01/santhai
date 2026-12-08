// All the shop's rules in one place: searching, accounts, orders and reviews.
// It talks to whichever driver is plugged in (MongoDB Atlas or the local file).
import crypto from 'node:crypto';
import { products as catalog, departments } from '../data/catalog.js';
import { HttpError } from '../errors.js';
import { buildFilter, SORTS, facetsFrom, publicProduct, money, DELIVERY_FEE, DELIVERY_FREE_ABOVE } from './query.js';

const validId = (id) => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id);
const iso = (d) => (d instanceof Date ? d.toISOString() : d);

// An online payment holds the items for this long. After that they go back on the shelf.
const HOLD_MINUTES = 15;
// Payment states that count as a placed order.
const PLACED = ['paid', 'cod'];
// Orders made before payments existed have no payment state: they were either cash on delivery or a demo payment.
export const paymentStatusOf = (o) => o.paymentStatus ?? (o.paymentMethod === 'cod' ? 'cod' : 'paid');
const CLOSED = {
  paid: 'This order is already placed.',
  cod: 'This order is already placed.',
  cancelled: 'This payment was cancelled. Nothing was charged.',
  expired: 'This payment window timed out. Nothing was charged. Please place the order again.',
};

// Demo tracking: an order moves through the stages on its own so the Orders page feels alive.
const STAGES = ['placed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];
const STAGE_AFTER_MINUTES = [0, 2, 5, 9, 15];
function stageFor(createdAt) {
  const minutes = (Date.now() - new Date(createdAt).getTime()) / 60000;
  let stage = 0;
  STAGE_AFTER_MINUTES.forEach((m, i) => {
    if (minutes >= m) stage = i;
  });
  return STAGES[stage];
}

export const publicUser = (u) => (u ? { id: String(u._id), name: u.name, email: u.email } : null);

export function publicOrder(o) {
  const createdAt = iso(o.createdAt);
  const paymentStatus = paymentStatusOf(o);
  // Tracking starts when the order is placed: at once for cash on delivery, after payment otherwise.
  const status = PLACED.includes(paymentStatus) ? stageFor(iso(o.placedAt) ?? createdAt) : paymentStatus === 'pending' ? 'awaiting_payment' : 'cancelled';
  return {
    id: String(o._id),
    items: o.items,
    address: o.address,
    paymentMethod: o.paymentMethod,
    payment: { status: paymentStatus, reference: o.payment?.paymentId ?? null, paidAt: iso(o.payment?.paidAt) ?? null },
    expiresAt: iso(o.expiresAt) ?? null,
    subtotal: o.subtotal,
    delivery: o.delivery,
    total: o.total,
    status,
    createdAt,
  };
}

export class Store {
  constructor(driver) {
    this.d = driver;
  }

  get kind() {
    return this.d.kind;
  }

  async init() {
    await this.d.init();
    await this.d.bulkUpsert('products', 'slug', catalog, {
      keepOnUpdate: ['stock', 'sold', 'rating', 'ratingCount', 'ratingDist'],
    });
    // Products that are no longer in the catalogue (for example after a rename) are removed.
    await this.d.prune('products', 'slug', catalog.map((p) => p.slug));
  }

  async close() {
    await this.d.close();
  }

  // ---------- Products ----------
  async search(params = {}) {
    const page = Math.max(1, params.page ?? 1);
    const limit = Math.min(150, Math.max(1, params.limit ?? 24));
    const sort = SORTS[params.sort] ?? SORTS.relevance;
    const filter = buildFilter(params);
    const facetFilter = buildFilter({ q: params.q, department: params.department, deal: params.deal });

    const [total, docs, facetDocs] = await Promise.all([
      this.d.count('products', filter),
      this.d.find('products', filter, { sort, skip: (page - 1) * limit, limit }),
      this.d.find('products', facetFilter, { fields: ['brand', 'category', 'price'] }),
    ]);

    const inCategory = params.category ? facetDocs.filter((d) => d.category === params.category) : facetDocs;
    const facets = { ...facetsFrom(inCategory), categories: facetsFrom(facetDocs).categories };
    return { items: docs.map(publicProduct), total, page, pages: Math.max(1, Math.ceil(total / limit)), facets };
  }

  async productBySlug(slug) {
    return publicProduct(await this.d.findOne('products', { slug }));
  }

  async productsBySlugs(slugs) {
    if (!slugs.length) return [];
    const docs = await this.d.find('products', { slug: { $in: slugs } });
    return docs.map(publicProduct);
  }

  async related(product, n = 8) {
    const sameCategory = await this.d.find(
      'products',
      { category: product.category, slug: { $ne: product.slug } },
      { sort: SORTS.popular, limit: n },
    );
    let docs = sameCategory;
    if (docs.length < n) {
      const more = await this.d.find(
        'products',
        { department: product.department, slug: { $nin: [product.slug, ...docs.map((d) => d.slug)] } },
        { sort: SORTS.popular, limit: n - docs.length },
      );
      docs = docs.concat(more);
    }
    return docs.map(publicProduct);
  }

  async suggest(q, n = 6) {
    const needle = String(q ?? '').trim().toLowerCase();
    if (!needle) return { products: [], departments: [] };
    const docs = await this.d.find('products', buildFilter({ q }), { sort: SORTS.popular, limit: n });
    return {
      products: docs.map((d) => ({ slug: d.slug, name: d.name, photo: d.photo, price: d.price, category: d.category })),
      departments: departments
        .filter((d) => d.name.toLowerCase().includes(needle) || d.categories.some((c) => c.toLowerCase().includes(needle)))
        .map((d) => ({ key: d.key, name: d.name })),
    };
  }

  async departments() {
    const docs = await this.d.find('products', {}, { fields: ['department', 'category', 'price', 'photo', 'deal'] });
    return departments.map((dep) => {
      const mine = docs.filter((p) => p.department === dep.key);
      const categories = dep.categories
        .map((name) => ({ name, count: mine.filter((p) => p.category === name).length }))
        .filter((c) => c.count > 0);
      return {
        ...dep,
        categories,
        count: mine.length,
        deals: mine.filter((p) => p.deal).length,
        from: mine.length ? Math.min(...mine.map((p) => p.price)) : 0,
      };
    }).filter((d) => d.count > 0);
  }

  // ---------- Accounts ----------
  async userByEmail(email) {
    return this.d.findOne('users', { email: String(email).trim().toLowerCase() });
  }

  async userById(id) {
    if (!validId(id)) return null;
    return this.d.findOne('users', { _id: id });
  }

  async createUser({ name, email, passwordHash }) {
    const clean = String(email).trim().toLowerCase();
    if (await this.userByEmail(clean)) throw new HttpError(409, 'An account with this email already exists. Try signing in.');
    return this.d.insert('users', { name: name.trim(), email: clean, passwordHash });
  }

  // ---------- Orders and payments ----------
  // Checks a cart against the real catalogue and prices it here, so the browser can never set its own prices.
  async priceItems(items) {
    // Merge repeated lines, then check every line against the real catalogue.
    const wanted = new Map();
    for (const it of items) wanted.set(it.slug, (wanted.get(it.slug) ?? 0) + it.qty);
    const docs = await this.d.find('products', { slug: { $in: [...wanted.keys()] } });
    const bySlug = new Map(docs.map((d) => [d.slug, d]));

    const lines = [];
    for (const [slug, qty] of wanted) {
      const p = bySlug.get(slug);
      if (!p) throw new HttpError(400, 'One of the items in your cart is no longer sold. Please update your cart.');
      if (qty > 10) throw new HttpError(400, `You can order up to 10 of ${p.name}.`);
      if (p.stock < qty) {
        throw new HttpError(409, p.stock > 0 ? `Only ${p.stock} left of ${p.name}. Please lower the quantity.` : `${p.name} is sold out.`);
      }
      lines.push({ slug, name: p.name, photo: p.photo, price: p.price, qty });
    }

    const subtotal = money(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
    const delivery = subtotal >= DELIVERY_FREE_ABOVE ? 0 : DELIVERY_FEE;
    return { lines, subtotal, delivery, total: money(subtotal + delivery) };
  }

  // Takes the stock one line at a time. If a line fails, gives back what was already taken.
  async takeStock(lines) {
    const taken = [];
    try {
      for (const l of lines) {
        const changed = await this.d.update(
          'products',
          { slug: l.slug, stock: { $gte: l.qty } },
          { $inc: { stock: -l.qty, sold: l.qty } },
        );
        if (!changed) throw new HttpError(409, `${l.name} just sold out. Please update your cart.`);
        taken.push(l);
      }
    } catch (err) {
      await this.giveStockBack(taken);
      throw err;
    }
  }

  async giveStockBack(lines) {
    for (const l of lines) await this.d.update('products', { slug: l.slug }, { $inc: { stock: l.qty, sold: -l.qty } });
  }

  // Pay on delivery is placed at once. An online payment is saved as "pending": the items are held and the shopper
  // pays in the gateway's window. It only becomes a placed order when verifyPayment has checked the gateway's signature.
  async createOrder(user, { items, address, paymentMethod }, gateway) {
    await this.expireStale();
    await this.closeOpenPayments(user);
    const { lines, subtotal, delivery, total } = await this.priceItems(items);
    await this.takeStock(lines);
    try {
      const now = new Date();
      const doc = { userId: String(user._id), items: lines, address, paymentMethod, subtotal, delivery, total, status: 'placed', createdAt: now };
      let session = null;
      if (paymentMethod === 'cod') {
        Object.assign(doc, { paymentStatus: 'cod', placedAt: now.toISOString() });
      } else {
        const opened = await gateway.createSession({ amount: total, receipt: `SN${crypto.randomBytes(5).toString('hex').toUpperCase()}` });
        session = { ...opened, amount: Math.round(total * 100), currency: 'INR' };
        Object.assign(doc, {
          paymentStatus: 'pending',
          expiresAt: new Date(now.getTime() + HOLD_MINUTES * 60000).toISOString(),
          payment: { provider: opened.provider, providerOrderId: opened.providerOrderId },
        });
      }
      const order = await this.d.insert('orders', doc);
      return { order: publicOrder(order), session };
    } catch (err) {
      await this.giveStockBack(lines);
      throw err;
    }
  }

  // Starting again closes this shopper's earlier unfinished payment (a closed tab, a dropped connection), so the items
  // it was holding are free to buy again instead of looking out of stock.
  async closeOpenPayments(user) {
    const open = await this.d.find('orders', { userId: String(user._id), paymentStatus: 'pending' });
    for (const o of open) {
      const changed = await this.d.update('orders', { _id: String(o._id), paymentStatus: 'pending' }, { $set: { paymentStatus: 'cancelled' } });
      if (changed) await this.giveStockBack(o.items);
    }
  }

  // The order record itself, whatever state it is in, as long as it belongs to this person.
  async ownOrderDoc(user, id) {
    const doc = validId(id) ? await this.d.findOne('orders', { _id: id, userId: String(user._id) }) : null;
    if (!doc) throw new HttpError(404, 'We could not find that order.');
    return doc;
  }

  // An order that is still waiting for its payment.
  async pendingOrderDoc(user, id) {
    await this.expireStale();
    const doc = await this.ownOrderDoc(user, id);
    const status = paymentStatusOf(doc);
    if (status !== 'pending') throw new HttpError(409, CLOSED[status]);
    return doc;
  }

  // The gateway says "paid". The shop only believes it after the signature checks out.
  async verifyPayment(user, id, { paymentId, signature }, gateway) {
    await this.expireStale();
    const doc = await this.ownOrderDoc(user, id);
    const status = paymentStatusOf(doc);
    if (status === 'paid' && doc.payment?.paymentId === paymentId) return publicOrder(doc); // the same answer twice
    if (status !== 'pending') throw new HttpError(409, CLOSED[status]);
    if (!gateway.verify(doc, { paymentId, signature })) {
      throw new HttpError(400, 'We could not confirm that payment, so the order was not placed. Please try again.');
    }
    const at = new Date().toISOString();
    await this.d.update(
      'orders',
      { _id: String(doc._id), paymentStatus: 'pending' },
      { $set: { paymentStatus: 'paid', placedAt: at, payment: { ...doc.payment, paymentId, paidAt: at } } },
    );
    const fresh = await this.d.findOne('orders', { _id: String(doc._id) });
    const now = paymentStatusOf(fresh);
    if (now !== 'paid') throw new HttpError(409, CLOSED[now]);
    return publicOrder(fresh);
  }

  // The shopper closed the payment window: the order is cancelled and the items go back on the shelf.
  async cancelPayment(user, id) {
    await this.expireStale();
    const doc = await this.ownOrderDoc(user, id);
    if (paymentStatusOf(doc) !== 'pending') return publicOrder(doc);
    const changed = await this.d.update('orders', { _id: String(doc._id), paymentStatus: 'pending' }, { $set: { paymentStatus: 'cancelled' } });
    if (changed) await this.giveStockBack(doc.items);
    return publicOrder(await this.d.findOne('orders', { _id: String(doc._id) }));
  }

  // Payments nobody finished in time are closed and their items go back on the shelf.
  async expireStale(now = new Date()) {
    const stale = await this.d.find('orders', { paymentStatus: 'pending', expiresAt: { $lt: now.toISOString() } });
    let closed = 0;
    for (const o of stale) {
      const changed = await this.d.update('orders', { _id: String(o._id), paymentStatus: 'pending' }, { $set: { paymentStatus: 'expired' } });
      if (changed) {
        await this.giveStockBack(o.items);
        closed += 1;
      }
    }
    return closed;
  }

  // The orders list only shows orders that are really placed, not payments that were never finished.
  async ordersFor(userId) {
    await this.expireStale();
    const docs = await this.d.find(
      'orders',
      { userId: String(userId), $or: [{ paymentStatus: { $exists: false } }, { paymentStatus: { $in: PLACED } }] },
      { sort: { createdAt: -1 } },
    );
    return docs.map(publicOrder);
  }

  async orderFor(userId, id) {
    if (!validId(id)) return null;
    await this.expireStale();
    const doc = await this.d.findOne('orders', { _id: id, userId: String(userId) });
    return doc ? publicOrder(doc) : null;
  }

  // ---------- Reviews ----------
  async reviewsFor(slug) {
    const docs = await this.d.find('reviews', { slug }, { sort: { createdAt: -1 }, limit: 50 });
    return docs.map((r) => ({
      id: String(r._id),
      userName: r.userName,
      rating: r.rating,
      title: r.title,
      body: r.body,
      createdAt: iso(r.createdAt),
    }));
  }

  // One review per person per product. The product's average moves with it.
  async saveReview(user, slug, { rating, title, body }) {
    const product = await this.d.findOne('products', { slug });
    if (!product) throw new HttpError(404, 'Product not found.');
    const existing = await this.d.findOne('reviews', { slug, userId: String(user._id) });

    let count = product.ratingCount ?? 0;
    let sum = (product.rating ?? 0) * count;
    const dist = [...(product.ratingDist ?? [0, 0, 0, 0, 0])];
    if (existing) {
      sum += rating - existing.rating;
      dist[5 - existing.rating] = Math.max(0, dist[5 - existing.rating] - 1);
      dist[5 - rating] += 1;
      await this.d.update('reviews', { _id: String(existing._id) }, { $set: { rating, title, body, createdAt: new Date() } });
    } else {
      sum += rating;
      count += 1;
      dist[5 - rating] += 1;
      await this.d.insert('reviews', { slug, userId: String(user._id), userName: user.name, rating, title, body, createdAt: new Date() });
    }
    await this.d.update(
      'products',
      { slug },
      { $set: { rating: Math.round((sum / count) * 100) / 100, ratingCount: count, ratingDist: dist } },
    );
    return this.reviewsFor(slug);
  }
}
