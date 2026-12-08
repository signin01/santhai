// Checks the Vercel entry the way Vercel runs it, with a temporary local store standing in for Atlas:  node test/vercel.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

// Start the way Vercel does: production mode, and none of the settings added yet.
process.env.NODE_ENV = 'production';
delete process.env.MONGODB_URI;
delete process.env.JWT_SECRET;

const { createServerlessApp, setupProblem, explainAtlasError } = await import('../server/serverless.js');
const { createFileDriver } = await import('../server/store/file-driver.js');
const { Store } = await import('../server/store/store.js');
const { products } = await import('../server/data/catalog.js');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'santhai-vercel-'));
let connects = 0;
let failWith = null;
let sweeps = 0;
const connect = async () => {
  connects += 1;
  if (failWith) {
    const err = failWith;
    failWith = null;
    throw err;
  }
  const store = new Store(createFileDriver(path.join(tmp, 'store.json')));
  await store.init();
  const expire = store.expireStale.bind(store);
  store.expireStale = (...args) => {
    sweeps += 1;
    return expire(...args);
  };
  return store;
};

const servers = [];
const serve = (handler) =>
  new Promise((resolve) => {
    const server = http.createServer(handler).listen(0, () => {
      servers.push(server);
      resolve(`http://127.0.0.1:${server.address().port}`);
    });
  });
test.after(() => {
  servers.forEach((s) => {
    s.closeAllConnections?.();
    s.close();
  });
  fs.rmSync(tmp, { recursive: true, force: true });
});

const caller = (base) => async (method, url, body, token) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};

// Vercel can read and parse the body before the server code runs. This does the same.
const readsBodyFirst = (handler) => async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  if (raw) req.body = JSON.parse(raw);
  handler(req, res);
};

const address = { name: 'Test Buyer', phone: '9876543210', line1: '12 Market Street', line2: '', city: 'Thanjavur', state: 'Tamil Nadu', pincode: '613001' };
const stocked = products.find((p) => p.stock >= 20);
const oneShop = createServerlessApp({ connect });
const base = await serve(oneShop);
const call = caller(base);

test('a missing setting is explained instead of crashing the function', async () => {
  const res = await call('GET', '/api/health');
  assert.equal(res.status, 503);
  assert.match(res.body.error, /MONGODB_URI/);
  assert.match(res.body.error, /JWT_SECRET/);
  assert.match(res.body.error, /Environment Variables/);
  assert.equal(connects, 0);
  assert.equal(setupProblem({ MONGODB_URI: 'mongodb://x', JWT_SECRET: 'x'.repeat(40) }), '');
});

test('a short secret is refused with a clear message', async () => {
  process.env.MONGODB_URI = 'mongodb://stand-in.invalid/santhai';
  process.env.JWT_SECRET = 'too-short';
  const res = await call('GET', '/api/health');
  assert.equal(res.status, 503);
  assert.match(res.body.error, /too short/);
  assert.equal(connects, 0);
});

test('a database that cannot be reached is explained, and tried again on the next request', async () => {
  process.env.JWT_SECRET = 'a-long-random-secret-for-the-test-run-0123456789';
  failWith = new Error('Server selection timed out after 9000 ms');
  const down = await call('GET', '/api/health');
  assert.equal(down.status, 503);
  assert.match(down.body.error, /0\.0\.0\.0\/0/);
  assert.equal(connects, 1);

  const up = await call('GET', '/api/health');
  assert.equal(up.status, 200);
  assert.equal(up.body.ok, true);
  assert.equal(connects, 2);

  // Once it is ready, later requests do not connect again.
  await call('GET', '/api/departments');
  await call('GET', '/api/departments');
  assert.equal(connects, 2);
});

test('requests that arrive together share one start-up', async () => {
  const before = connects;
  const together = await serve(createServerlessApp({ connect }));
  const results = await Promise.all(Array.from({ length: 6 }, () => caller(together)('GET', '/api/health')));
  assert.ok(results.every((r) => r.status === 200));
  assert.equal(connects, before + 1);
});

test('the shop works through it: products, sign-up, sign-in and an order', async () => {
  const list = await call('GET', '/api/products?limit=5');
  assert.equal(list.status, 200);
  assert.equal(list.body.items.length, 5);

  // The two searches that failed on the live site.
  assert.equal((await call('GET', '/api/products?deal=1&sort=discount')).status, 200);
  assert.equal((await call('GET', '/api/products?department=electronics&category=Headphones&max=500')).status, 200);

  const signedUp = await call('POST', '/api/auth/register', { name: 'Vercel Tester', email: 'v1@example.com', password: 'a-long-password' });
  assert.equal(signedUp.status, 201);
  const signedIn = await call('POST', '/api/auth/login', { email: 'v1@example.com', password: 'a-long-password' });
  assert.equal(signedIn.status, 200);
  const me = await call('GET', '/api/auth/me', null, signedIn.body.token);
  assert.equal(me.body.user.email, 'v1@example.com');

  const placed = await call('POST', '/api/orders', { items: [{ slug: stocked.slug, qty: 1 }], address, paymentMethod: 'cod' }, signedIn.body.token);
  assert.equal(placed.status, 201);
  assert.equal(placed.body.order.status, 'placed');
});

test('a body that Vercel already read is still understood', async () => {
  const early = caller(await serve(readsBodyFirst(oneShop)));
  const signedUp = await early('POST', '/api/auth/register', { name: 'Early Reader', email: 'v2@example.com', password: 'a-long-password' });
  assert.equal(signedUp.status, 201);
  const placed = await early('POST', '/api/orders', { items: [{ slug: stocked.slug, qty: 1 }], address, paymentMethod: 'cod' }, signedUp.body.token);
  assert.equal(placed.status, 201);
  const bad = await early('POST', '/api/auth/login', { email: 'not-an-email', password: 'x' });
  assert.equal(bad.status, 400);
});

test('unpaid orders are released at most once a minute', async () => {
  let now = 10_000_000;
  const timed = caller(await serve(createServerlessApp({ connect, clock: () => now })));
  const before = sweeps;
  await timed('GET', '/api/health');
  await timed('GET', '/api/health');
  assert.equal(sweeps, before + 1);
  now += 30_000;
  await timed('GET', '/api/health');
  assert.equal(sweeps, before + 1);
  now += 31_000;
  await timed('GET', '/api/health');
  assert.equal(sweeps, before + 2);
});

test('errors never repeat the database link', () => {
  const text = explainAtlasError(new Error('Invalid scheme near mongodb+srv://person:secret-pass@cluster0.example.mongodb.net/santhai'));
  assert.ok(!text.includes('secret-pass'));
  assert.ok(!text.includes('person'));
  assert.match(explainAtlasError(new Error('bad auth : authentication failed')), /username or password/);
  assert.match(explainAtlasError(new Error('querySrv ENOTFOUND _mongodb._tcp.x')), /not found/);
});

test('vercel.json sends /api to the server and everything else to the site', async () => {
  const config = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  const route = (url) => config.rewrites.find((r) => new RegExp(`^${r.source}$`).test(url))?.destination;
  assert.equal(route('/api/products'), '/api');
  assert.equal(route('/api/auth/me'), '/api');
  assert.equal(route('/shop'), '/index.html');
  assert.equal(route('/orders/abc/done'), '/index.html');
  assert.ok(fs.existsSync(new URL('../api/index.js', import.meta.url)));
  assert.ok(config.functions['api/index.js']);

  // api/index.js must hand Vercel an Express app, and loading it must not touch the settings or the database.
  const entry = (await import('../api/index.js')).default;
  assert.equal(typeof entry, 'function');
  assert.equal(typeof entry.listen, 'function');
});
