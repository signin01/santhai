// Runs the whole shop API against a temporary local file store:  npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createFileDriver } from '../server/store/file-driver.js';
import { Store } from '../server/store/store.js';
import { createApp } from '../server/app.js';
import { products, departments } from '../server/data/catalog.js';
import { PHOTOS } from '../shared/photos.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'santhai-'));
const store = new Store(createFileDriver(path.join(tmp, 'store.json')));
await store.init();
const server = createApp(store, { quiet: true }).listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;
test.after(async () => {
  server.close();
  await store.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

const call = async (method, url, body, token) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};

const address = { name: 'Test Buyer', phone: '9876543210', line1: '12 Market Street', line2: '', city: 'Thanjavur', state: 'Tamil Nadu', pincode: '613001' };

test('catalogue data is consistent', () => {
  const photoIds = new Set(PHOTOS.map((p) => p.id));
  const slugs = new Set();
  for (const p of products) {
    assert.ok(!slugs.has(p.slug), `duplicate slug ${p.slug}`);
    slugs.add(p.slug);
    assert.ok(p.price < p.mrp, `${p.slug} price must be below MRP`);
    for (const id of p.photos) assert.ok(photoIds.has(id), `${p.slug} uses unknown photo ${id}`);
    assert.ok(departments.some((d) => d.key === p.department && d.categories.includes(p.category)), `${p.slug} has an unknown department or category`);
    assert.equal(p.ratingDist.length, 5);
  }
  for (const d of departments) assert.ok(photoIds.has(d.cover), `cover photo for ${d.key} missing`);
  // No invented brands: a product either says "Generic" or carries its real brand in its own name.
  for (const p of products) {
    assert.ok(p.brand === 'Generic' || p.name.toLowerCase().includes(p.brand.toLowerCase()), `${p.slug}: brand "${p.brand}" is not in the name`);
    assert.ok(!/from Generic/.test(p.description), `${p.slug}: description should not say "from Generic"`);
  }
  for (const photo of PHOTOS) assert.ok(['cutout', 'scene'].includes(photo.mode), `photo ${photo.id} needs mode cutout or scene`);
  const used = new Set(products.flatMap((p) => p.photos));
  assert.deepEqual([...photoIds].filter((id) => !used.has(id)), [], 'every photo should be used by a product');
});

test('products that left the catalogue are removed on start', async () => {
  const file = path.join(tmp, 'old-store.json');
  const oldProduct = { _id: 'a'.repeat(24), slug: 'ezhil-nova-5g-smartphone', name: 'Ezhil Nova 5G Smartphone', brand: 'Ezhil', price: 1, mrp: 2 };
  fs.writeFileSync(file, JSON.stringify({ products: [oldProduct], users: [], orders: [], reviews: [] }));
  const old = new Store(createFileDriver(file));
  await old.init();
  const { total, items } = await old.search({ limit: 48 });
  assert.equal(total, products.length);
  assert.ok(!items.some((p) => p.slug === oldProduct.slug));
  await old.close();
});

test('health and departments', async () => {
  const h = await call('GET', '/health');
  assert.equal(h.status, 200);
  assert.equal(h.body.ok, true);
  const d = await call('GET', '/departments');
  assert.equal(d.body.departments.length, departments.length);
  assert.ok(d.body.departments.every((x) => x.count > 0 && x.from > 0));
  assert.ok(d.body.departments.every((x) => x.count >= 8), 'every department needs a few products to browse');
});

test('search, filter, sort and pages', async () => {
  const all = await call('GET', '/products?limit=48');
  assert.equal(all.body.total, products.length);
  assert.ok(all.body.facets.brands.length > 5);

  // The home page asks for up to 150 of the most popular products. Every department needs its full set of cards in them.
  const popular = await call('GET', '/products?sort=popular&limit=150');
  assert.equal(popular.body.items.length, Math.min(150, products.length));
  for (const dep of departments) {
    const own = products.filter((p) => p.department === dep.key).length;
    assert.ok(popular.body.items.filter((p) => p.department === dep.key).length >= Math.min(8, own), `${dep.key} is missing from the popular list`);
  }
  assert.equal((await call('GET', '/products?limit=151')).status, 400);

  const q = await call('GET', '/products?q=headphones');
  assert.ok(q.body.total >= 4);
  assert.ok(q.body.items.every((p) => /headphone/i.test(`${p.name} ${p.category} ${p.tags.join(' ')}`)));

  const two = await call('GET', '/products?q=wireless%20keyboard');
  assert.ok(two.body.items.every((p) => /wireless/i.test(p.name + p.highlights.join(' ') + p.tags.join(' ')) || /keyboard/i.test(p.name)));

  const cat = await call('GET', '/products?department=fashion&category=Watches');
  assert.ok(cat.body.total >= 3 && cat.body.items.every((p) => p.category === 'Watches'));
  assert.ok(cat.body.facets.categories.length > 1, 'sibling categories stay visible');

  const price = await call('GET', '/products?min=1000&max=2000&sort=price-asc&limit=48');
  const prices = price.body.items.map((p) => p.price);
  assert.ok(prices.every((x) => x >= 1000 && x <= 2000));
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));

  const desc = await call('GET', '/products?sort=price-desc&limit=5');
  assert.ok(desc.body.items[0].price >= desc.body.items[1].price);

  const p1 = await call('GET', '/products?limit=10&page=1&sort=price-asc');
  const p2 = await call('GET', '/products?limit=10&page=2&sort=price-asc');
  assert.equal(p1.body.pages, Math.ceil(products.length / 10));
  assert.ok(p1.body.items.at(-1).price <= p2.body.items[0].price);
  assert.equal(new Set([...p1.body.items, ...p2.body.items].map((p) => p.slug)).size, 20);

  const deals = await call('GET', '/products?deal=1&limit=48');
  assert.ok(deals.body.items.every((p) => p.discountPct >= 40));
  const brand = await call('GET', '/products?brand=Nike,Casio&limit=48');
  assert.ok(brand.body.total >= 2 && brand.body.items.every((p) => ['Nike', 'Casio'].includes(p.brand)));
  const top = await call('GET', '/products?rating=4.3&limit=48');
  assert.ok(top.body.items.every((p) => p.rating >= 4.3));
  const none = await call('GET', '/products?q=zzzzqqq');
  assert.equal(none.body.total, 0);
  const odd = await call('GET', '/products?q=%28%5B%2B%2A');
  assert.equal(odd.status, 200);
  const bad = await call('GET', '/products?page=0');
  assert.equal(bad.status, 400);
});

test('product detail, related and suggestions', async () => {
  const slug = products[0].slug;
  const r = await call('GET', `/products/${slug}`);
  assert.equal(r.status, 200);
  assert.equal(r.body.product.slug, slug);
  assert.ok(r.body.related.length > 0 && r.body.related.every((p) => p.slug !== slug));
  assert.equal((await call('GET', '/products/nope-nope')).status, 404);
  const by = await call('GET', `/products/by-slugs?slugs=${products[1].slug},${products[2].slug}`);
  assert.equal(by.body.items.length, 2);
  const s = await call('GET', '/suggest?q=watch');
  assert.ok(s.body.products.length > 0);
  assert.ok(s.body.departments.length >= 0);
});

let token;
test('accounts', async () => {
  const bad = await call('POST', '/auth/register', { name: 'A', email: 'nope', password: '123' });
  assert.equal(bad.status, 400);
  const reg = await call('POST', '/auth/register', { name: 'Test Buyer', email: 'Buyer@Example.com', password: 'a-strong-pass' });
  assert.equal(reg.status, 201);
  assert.equal(reg.body.user.email, 'buyer@example.com');
  assert.ok(!JSON.stringify(reg.body).includes('passwordHash'));
  assert.equal((await call('POST', '/auth/register', { name: 'Again', email: 'buyer@example.com', password: 'a-strong-pass' })).status, 409);
  assert.equal((await call('POST', '/auth/login', { email: 'buyer@example.com', password: 'wrong-pass' })).status, 401);
  const login = await call('POST', '/auth/login', { email: 'BUYER@example.com', password: 'a-strong-pass' });
  assert.equal(login.status, 200);
  token = login.body.token;
  const me = await call('GET', '/auth/me', null, token);
  assert.equal(me.body.user.name, 'Test Buyer');
  assert.equal((await call('GET', '/auth/me', null, 'garbage')).status, 401);
});

test('orders take stock, price on the server and track status', async () => {
  const cheap = products.find((p) => p.price < 400) ?? products.reduce((a, b) => (a.price < b.price ? a : b));
  const dear = products.find((p) => p.price > 20000);
  assert.equal((await call('POST', '/orders', { items: [{ slug: cheap.slug, qty: 1 }], address, paymentMethod: 'cod' })).status, 401);

  const before = (await call('GET', `/products/${dear.slug}`)).body.product.stock;
  const res = await call('POST', '/orders', { items: [{ slug: dear.slug, qty: 2 }, { slug: dear.slug, qty: 1 }], address, paymentMethod: 'cod', total: 1 }, token);
  assert.equal(res.status, 201, JSON.stringify(res.body));
  assert.equal(res.body.order.subtotal, dear.price * 3);
  assert.equal(res.body.order.delivery, 0);
  assert.equal(res.body.order.total, dear.price * 3);
  assert.equal(res.body.order.status, 'placed');
  assert.equal((await call('GET', `/products/${dear.slug}`)).body.product.stock, before - 3);

  const small = await call('POST', '/orders', { items: [{ slug: cheap.slug, qty: 1 }], address, paymentMethod: 'cod' }, token);
  assert.equal(small.body.order.delivery, cheap.price >= 499 ? 0 : 40);
  assert.equal(small.body.order.total, cheap.price + small.body.order.delivery);

  const tooMany = await call('POST', '/orders', { items: [{ slug: dear.slug, qty: 10 }], address, paymentMethod: 'cod' }, token);
  if (before - 3 < 10) assert.equal(tooMany.status, 409);
  assert.equal((await call('POST', '/orders', { items: [{ slug: 'ghost', qty: 1 }], address, paymentMethod: 'cod' }, token)).status, 400);
  assert.equal((await call('POST', '/orders', { items: [], address, paymentMethod: 'cod' }, token)).status, 400);
  assert.equal((await call('POST', '/orders', { items: [{ slug: cheap.slug, qty: 1 }], address: { ...address, pincode: '12' }, paymentMethod: 'cod' }, token)).status, 400);

  const list = await call('GET', '/orders', null, token);
  assert.equal(list.body.orders.length, 2 + (tooMany.status === 201 ? 1 : 0));
  const one = await call('GET', `/orders/${res.body.order.id}`, null, token);
  assert.equal(one.body.order.items[0].slug, dear.slug);
  assert.equal((await call('GET', '/orders/ffffffffffffffffffffffff', null, token)).status, 404);
  assert.equal((await call('GET', '/orders/not-an-id', null, token)).status, 404);

  // Another person cannot read this order.
  const other = await call('POST', '/auth/register', { name: 'Other Person', email: 'other@example.com', password: 'another-pass' });
  assert.equal((await call('GET', `/orders/${res.body.order.id}`, null, other.body.token)).status, 404);
});

test('a sold-out product cannot be bought and a failed order gives stock back', async () => {
  const a = products[3];
  const b = products[4];
  const stockA = (await call('GET', `/products/${a.slug}`)).body.product.stock;
  // Use up product b completely, then try an order that includes both.
  const stockB = (await call('GET', `/products/${b.slug}`)).body.product.stock;
  for (let left = stockB; left > 0; left -= 10) {
    const qty = Math.min(10, left);
    const r = await call('POST', '/orders', { items: [{ slug: b.slug, qty }], address, paymentMethod: 'cod' }, token);
    assert.equal(r.status, 201);
  }
  const fail = await call('POST', '/orders', { items: [{ slug: a.slug, qty: 1 }, { slug: b.slug, qty: 1 }], address, paymentMethod: 'cod' }, token);
  assert.equal(fail.status, 409);
  assert.equal((await call('GET', `/products/${a.slug}`)).body.product.stock, stockA);
});

test('reviews change the average', async () => {
  const slug = products.reduce((a, b) => (a.ratingCount < b.ratingCount ? a : b)).slug;
  const before = (await call('GET', `/products/${slug}`)).body.product;
  assert.equal((await call('POST', `/products/${slug}/reviews`, { rating: 5 })).status, 401);
  assert.equal((await call('POST', `/products/${slug}/reviews`, { rating: 9 }, token)).status, 400);
  const r1 = await call('POST', `/products/${slug}/reviews`, { rating: 1, title: 'Not for me', body: 'Too heavy.' }, token);
  assert.equal(r1.status, 201);
  let now = (await call('GET', `/products/${slug}`)).body.product;
  assert.equal(now.ratingCount, before.ratingCount + 1);
  assert.ok(now.rating < before.rating);
  const r2 = await call('POST', `/products/${slug}/reviews`, { rating: 5, title: 'Changed my mind', body: 'Great after a week.' }, token);
  assert.equal(r2.body.reviews.length, 1);
  now = (await call('GET', `/products/${slug}`)).body.product;
  assert.equal(now.ratingCount, before.ratingCount + 1, 'editing a review does not add a new rating');
  assert.ok(now.rating >= before.rating);
  assert.equal(now.ratingDist.reduce((a, b) => a + b, 0), before.ratingDist.reduce((a, b) => a + b, 0) + 1);
  const list = await call('GET', `/products/${slug}/reviews`);
  assert.equal(list.body.reviews[0].title, 'Changed my mind');
});

test('unknown routes and bad JSON give clean errors', async () => {
  assert.equal((await call('GET', '/nothing-here')).status, 404);
  const res = await fetch(base + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{oops' });
  assert.equal(res.status, 400);
});
