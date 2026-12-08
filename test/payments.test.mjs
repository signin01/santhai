// Checks the payment flow end to end against a temporary local store:  node test/payments.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { createFileDriver } from '../server/store/file-driver.js';
import { Store } from '../server/store/store.js';
import { createApp } from '../server/app.js';
import { createGateway } from '../server/payments/index.js';
import { createRazorpayGateway, keysFromEnv } from '../server/payments/razorpay.js';
import { products } from '../server/data/catalog.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'santhai-pay-'));
const store = new Store(createFileDriver(path.join(tmp, 'store.json')));
await store.init();

const demo = createGateway({ razorpay: null, jwtSecret: 'x'.repeat(40) });
const demoServer = createApp(store, { quiet: true, gateway: demo }).listen(0);
const demoBase = `http://127.0.0.1:${demoServer.address().port}/api`;
test.after(async () => {
  demoServer.close();
  await store.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

const make = (base) => async (method, url, body, token) => {
  const res = await fetch(base + url, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const call = make(demoBase);

const address = { name: 'Test Buyer', phone: '9876543210', line1: '12 Market Street', line2: '', city: 'Thanjavur', state: 'Tamil Nadu', pincode: '613001' };
const dear = products.find((p) => p.price >= 499 && p.stock >= 20);
const cheap = products.find((p) => p.price < 400 && p.stock >= 20);
const stockOf = async (slug) => (await call('GET', `/products/${slug}`)).body.product.stock;
const register = async (email) => (await call('POST', '/auth/register', { name: 'Pay Tester', email, password: 'a-long-password' })).body.token;
const order = (token, paymentMethod, slug = dear.slug, qty = 1) => call('POST', '/orders', { items: [{ slug, qty }], address, paymentMethod }, token);

test('pay on delivery is placed at once and has no payment session', async () => {
  const token = await register('cod@example.com');
  const before = await stockOf(dear.slug);
  const res = await order(token, 'cod');
  assert.equal(res.status, 201);
  assert.equal(res.body.payment, null);
  assert.equal(res.body.order.payment.status, 'cod');
  assert.equal(res.body.order.status, 'placed');
  assert.equal(await stockOf(dear.slug), before - 1);
  assert.equal((await call('GET', '/orders', null, token)).body.orders.length, 1);
});

test('an online order waits for payment, holds the items and stays out of the orders list', async () => {
  const token = await register('hold@example.com');
  const before = await stockOf(dear.slug);
  const ids = [];
  for (const method of ['upi', 'card', 'netbanking', 'wallet']) {
    const res = await order(token, method);
    assert.equal(res.status, 201, method);
    assert.equal(res.body.order.status, 'awaiting_payment');
    assert.equal(res.body.order.payment.status, 'pending');
    assert.equal(res.body.payment.provider, 'demo');
    assert.equal(res.body.payment.amount, res.body.order.total * 100);
    assert.match(res.body.payment.providerOrderId, /^order_[a-f0-9]{14}$/);
    assert.ok(res.body.order.expiresAt);
    ids.push(res.body.order.id);
  }
  // Only the newest attempt still holds its item. Starting again closed the ones before it.
  assert.equal(await stockOf(dear.slug), before - 1);
  const states = await Promise.all(ids.map(async (id) => (await call('GET', `/orders/${id}`, null, token)).body.order.payment.status));
  assert.deepEqual(states, ['cancelled', 'cancelled', 'cancelled', 'pending']);
  assert.equal((await call('GET', '/orders', null, token)).body.orders.length, 0);
});

test('trying again after an abandoned payment works, and nobody else can take what is held meanwhile', async () => {
  const token = await register('again@example.com');
  const other = await register('someone-else@example.com');
  await store.expireStale(new Date(Date.now() + 16 * 60000));
  const pick = products.find((p) => p.stock >= 2 && p.stock <= 10 && p.slug !== dear.slug && p.slug !== cheap.slug);
  assert.ok(pick, 'the catalogue has a product with only a few left');
  const before = await stockOf(pick.slug);
  // Hold everything that is left, then start again as if the first window had been closed by accident.
  const first = await order(token, 'upi', pick.slug, before);
  assert.equal(first.status, 201);
  assert.equal(await stockOf(pick.slug), 0);
  assert.equal((await order(other, 'cod', pick.slug, 1)).status, 409, 'held items cannot be bought by someone else');
  const second = await order(token, 'card', pick.slug, before);
  assert.equal(second.status, 201, 'the same shopper can start again');
  assert.equal(await stockOf(pick.slug), 0);
  assert.equal((await call('GET', `/orders/${first.body.order.id}`, null, token)).body.order.payment.status, 'cancelled');
  assert.equal((await call('POST', `/orders/${first.body.order.id}/payment/test-authorize`, { scenario: 'success' }, token)).status, 409, 'the closed attempt cannot be paid');
  await call('POST', `/orders/${second.body.order.id}/payment/cancel`, null, token);
  assert.equal(await stockOf(pick.slug), before);
});

test('the test gateway pays, the shop verifies, and the order is placed once', async () => {
  const token = await register('pay@example.com');
  const placed = await order(token, 'upi', cheap.slug, 2);
  const id = placed.body.order.id;

  const auth = await call('POST', `/orders/${id}/payment/test-authorize`, { scenario: 'success' }, token);
  assert.equal(auth.status, 200);
  assert.match(auth.body.paymentId, /^pay_[a-f0-9]{14}$/);

  // A wrong or altered signature is refused and the order keeps waiting.
  const bad = await call('POST', `/orders/${id}/payment/verify`, { paymentId: auth.body.paymentId, signature: `${'0'.repeat(63)}1` }, token);
  assert.equal(bad.status, 400);
  assert.equal((await call('GET', `/orders/${id}`, null, token)).body.order.payment.status, 'pending');
  assert.equal((await call('POST', `/orders/${id}/payment/verify`, { paymentId: 'pay_aaaaaaaaaaaaaa', signature: auth.body.signature }, token)).status, 400);

  const ok = await call('POST', `/orders/${id}/payment/verify`, { paymentId: auth.body.paymentId, signature: auth.body.signature }, token);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.order.payment.status, 'paid');
  assert.equal(ok.body.order.payment.reference, auth.body.paymentId);
  assert.equal(ok.body.order.status, 'placed');

  // Asking again with the same payment gives the same answer, and the order is listed once.
  const again = await call('POST', `/orders/${id}/payment/verify`, { paymentId: auth.body.paymentId, signature: auth.body.signature }, token);
  assert.equal(again.status, 200);
  assert.equal((await call('GET', '/orders', null, token)).body.orders.filter((o) => o.id === id).length, 1);
  // A paid order cannot be paid or cancelled again.
  assert.equal((await call('POST', `/orders/${id}/payment/test-authorize`, { scenario: 'success' }, token)).status, 409);
  const cancel = await call('POST', `/orders/${id}/payment/cancel`, null, token);
  assert.equal(cancel.body.order.payment.status, 'paid');
});

test('a payment for one order cannot be replayed on another, or used by someone else', async () => {
  const token = await register('mine@example.com');
  const a = (await order(token, 'card')).body.order.id;
  const paid = await call('POST', `/orders/${a}/payment/test-authorize`, { scenario: 'success' }, token);
  assert.equal((await call('POST', `/orders/${a}/payment/verify`, { paymentId: paid.body.paymentId, signature: paid.body.signature }, token)).status, 200);
  // A good payment from an earlier order does not work on a new one.
  const b = (await order(token, 'card')).body.order.id;
  assert.equal((await call('POST', `/orders/${b}/payment/verify`, { paymentId: paid.body.paymentId, signature: paid.body.signature }, token)).status, 400);

  const other = await register('other@example.com');
  assert.equal((await call('POST', `/orders/${b}/payment/test-authorize`, { scenario: 'success' }, other)).status, 404);
  assert.equal((await call('POST', `/orders/${b}/payment/verify`, { paymentId: paid.body.paymentId, signature: paid.body.signature }, other)).status, 404);
  assert.equal((await call('POST', `/orders/${b}/payment/cancel`, null, other)).status, 404);
  assert.equal((await call('POST', `/orders/${b}/payment/verify`, { paymentId: paid.body.paymentId, signature: paid.body.signature })).status, 401);
  await call('POST', `/orders/${b}/payment/cancel`, null, token);
});

test('a declined payment can be tried again, and cancelling gives the items back', async () => {
  const token = await register('decline@example.com');
  const before = await stockOf(dear.slug);
  const id = (await order(token, 'card')).body.order.id;
  assert.equal(await stockOf(dear.slug), before - 1);

  for (const scenario of ['card_declined', 'insufficient_funds', 'upi_declined', 'upi_expired', 'otp_failed', 'cancelled']) {
    const no = await call('POST', `/orders/${id}/payment/test-authorize`, { scenario }, token);
    assert.equal(no.status, 402, scenario);
    assert.equal(no.body.code, scenario);
    assert.ok(no.body.error.length > 10);
  }
  assert.equal((await call('POST', `/orders/${id}/payment/test-authorize`, { scenario: 'made-up' }, token)).status, 400);
  assert.equal((await call('GET', `/orders/${id}`, null, token)).body.order.payment.status, 'pending');

  const cancelled = await call('POST', `/orders/${id}/payment/cancel`, null, token);
  assert.equal(cancelled.body.order.payment.status, 'cancelled');
  assert.equal(cancelled.body.order.status, 'cancelled');
  assert.equal(await stockOf(dear.slug), before);
  assert.equal((await call('GET', '/orders', null, token)).body.orders.length, 0);
  // Cancelling twice gives nothing back twice.
  await call('POST', `/orders/${id}/payment/cancel`, null, token);
  assert.equal(await stockOf(dear.slug), before);
  // A cancelled payment cannot be paid late.
  assert.equal((await call('POST', `/orders/${id}/payment/test-authorize`, { scenario: 'success' }, token)).status, 409);
});

test('payments nobody finishes expire and the items go back on the shelf', async () => {
  const token = await register('late@example.com');
  await store.expireStale(new Date(Date.now() + 16 * 60000)); // close anything earlier tests left waiting
  const before = await stockOf(dear.slug);
  const placed = await order(token, 'wallet');
  const id = placed.body.order.id;
  const paid = await call('POST', `/orders/${id}/payment/test-authorize`, { scenario: 'success' }, token);
  assert.equal(await stockOf(dear.slug), before - 1);

  assert.equal(await store.expireStale(new Date(Date.now() + 5 * 60000)), 0, 'still held after 5 minutes');
  assert.equal(await store.expireStale(new Date(Date.now() + 16 * 60000)), 1, 'closed after 16 minutes');
  assert.equal(await stockOf(dear.slug), before);

  const late = await call('POST', `/orders/${id}/payment/verify`, { paymentId: paid.body.paymentId, signature: paid.body.signature }, token);
  assert.equal(late.status, 409);
  assert.match(late.body.error, /timed out/);
  assert.equal((await call('GET', `/orders/${id}`, null, token)).body.order.payment.status, 'expired');
  assert.equal((await call('GET', '/orders', null, token)).body.orders.length, 0);
});

test('orders made before payments existed still show up', async () => {
  const token = await register('old@example.com');
  const me = await store.userByEmail('old@example.com');
  const line = { slug: cheap.slug, name: cheap.name, photo: cheap.photo, price: cheap.price, qty: 1 };
  await store.d.insert('orders', { userId: String(me._id), items: [line], address, paymentMethod: 'upi', subtotal: cheap.price, delivery: 40, total: cheap.price + 40, status: 'placed', createdAt: new Date() });
  await store.d.insert('orders', { userId: String(me._id), items: [line], address, paymentMethod: 'cod', subtotal: cheap.price, delivery: 40, total: cheap.price + 40, status: 'placed', createdAt: new Date() });
  const list = (await call('GET', '/orders', null, token)).body.orders;
  assert.equal(list.length, 2);
  assert.deepEqual(list.map((o) => o.payment.status).sort(), ['cod', 'paid']);
  assert.ok(list.every((o) => o.status === 'placed'));
});

test('Razorpay: the order is opened with Razorpay, and only a correctly signed payment is accepted', async () => {
  const keySecret = 'test_secret_value_123';
  const seen = [];
  const fakeFetch = async (url, init) => {
    seen.push({ url, init });
    return { ok: true, status: 200, json: async () => ({ id: 'order_TestOrder12345', amount: JSON.parse(init.body).amount }) };
  };
  const gateway = createRazorpayGateway({ keyId: 'rzp_test_abc123XYZ', keySecret, fetchImpl: fakeFetch });
  const server = createApp(store, { quiet: true, gateway }).listen(0);
  const rz = make(`http://127.0.0.1:${server.address().port}/api`);
  try {
    const token = (await rz('POST', '/auth/register', { name: 'Razor Tester', email: 'razor@example.com', password: 'a-long-password' })).body.token;
    const before = await stockOf(dear.slug);
    const res = await rz('POST', '/orders', { items: [{ slug: dear.slug, qty: 1 }], address, paymentMethod: 'upi' }, token);
    assert.equal(res.status, 201);
    assert.equal(res.body.payment.provider, 'razorpay');
    assert.equal(res.body.payment.providerOrderId, 'order_TestOrder12345');
    assert.equal(res.body.payment.keyId, 'rzp_test_abc123XYZ');
    assert.equal(res.body.payment.amount, res.body.order.total * 100);
    assert.ok(!JSON.stringify(res.body).includes(keySecret), 'the secret key never goes to the browser');

    assert.equal(seen.length, 1);
    assert.equal(seen[0].url, 'https://api.razorpay.com/v1/orders');
    assert.equal(seen[0].init.headers.Authorization, `Basic ${Buffer.from(`rzp_test_abc123XYZ:${keySecret}`).toString('base64')}`);
    const sent = JSON.parse(seen[0].init.body);
    assert.equal(sent.amount, res.body.order.total * 100);
    assert.equal(sent.currency, 'INR');
    assert.match(sent.receipt, /^SN[A-F0-9]{10}$/);

    const id = res.body.order.id;
    const paymentId = 'pay_RazorTest12345';
    const good = crypto.createHmac('sha256', keySecret).update(`order_TestOrder12345|${paymentId}`).digest('hex');
    const wrongSecret = crypto.createHmac('sha256', 'someone-elses-secret').update(`order_TestOrder12345|${paymentId}`).digest('hex');
    assert.equal((await rz('POST', `/orders/${id}/payment/verify`, { paymentId, signature: wrongSecret }, token)).status, 400);
    assert.equal((await rz('POST', `/orders/${id}/payment/verify`, { paymentId: 'pay_Different12345', signature: good }, token)).status, 400);
    // The test-window route belongs to the built-in gateway only.
    assert.equal((await rz('POST', `/orders/${id}/payment/test-authorize`, { scenario: 'success' }, token)).status, 404);

    const ok = await rz('POST', `/orders/${id}/payment/verify`, { paymentId, signature: good }, token);
    assert.equal(ok.status, 200);
    assert.equal(ok.body.order.payment.status, 'paid');
    assert.equal(ok.body.order.payment.reference, paymentId);
    assert.equal(await stockOf(dear.slug), before - 1);
  } finally {
    server.close();
  }
});

test('Razorpay: if Razorpay cannot be reached the order is not kept and the items go back', async () => {
  const broken = createRazorpayGateway({ keyId: 'rzp_test_abc123XYZ', keySecret: 'test_secret_value_123', fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({ error: { description: 'Server error' } }) }) });
  const server = createApp(store, { quiet: true, gateway: broken }).listen(0);
  const rz = make(`http://127.0.0.1:${server.address().port}/api`);
  const quiet = console.error;
  console.error = () => {};
  try {
    const token = (await rz('POST', '/auth/register', { name: 'Down Tester', email: 'down@example.com', password: 'a-long-password' })).body.token;
    const before = await stockOf(dear.slug);
    const res = await rz('POST', '/orders', { items: [{ slug: dear.slug, qty: 1 }], address, paymentMethod: 'card' }, token);
    assert.equal(res.status, 502);
    assert.match(res.body.error, /not reachable/);
    assert.equal(await stockOf(dear.slug), before);
    assert.equal((await rz('GET', '/orders', null, token)).body.orders.length, 0);
    // Pay on delivery still works while Razorpay is down.
    assert.equal((await rz('POST', '/orders', { items: [{ slug: dear.slug, qty: 1 }], address, paymentMethod: 'cod' }, token)).status, 201);
  } finally {
    console.error = quiet;
    server.close();
  }
});

test('only Razorpay test keys are ever used', () => {
  const warnings = [];
  const warn = (m) => warnings.push(m);
  assert.equal(keysFromEnv({}, warn), null);
  assert.deepEqual(keysFromEnv({ RAZORPAY_KEY_ID: ' rzp_test_abc123XYZ ', RAZORPAY_KEY_SECRET: 'secretsecret' }, warn), { keyId: 'rzp_test_abc123XYZ', keySecret: 'secretsecret' });
  assert.equal(warnings.length, 0);
  assert.equal(keysFromEnv({ RAZORPAY_KEY_ID: 'rzp_live_abc123XYZ', RAZORPAY_KEY_SECRET: 'secretsecret' }, warn), null, 'live keys are ignored');
  assert.equal(keysFromEnv({ RAZORPAY_KEY_ID: 'rzp_test_abc123XYZ' }, warn), null, 'a key without its secret is ignored');
  assert.equal(warnings.length, 2);
  assert.ok(warnings.every((m) => /TEST keys/.test(m)));
  // With no usable keys the built-in gateway is chosen.
  assert.equal(createGateway({ razorpay: null, jwtSecret: 'x'.repeat(40) }).provider, 'demo');
  assert.equal(createGateway({ razorpay: { keyId: 'rzp_test_abc123XYZ', keySecret: 'secretsecret' }, jwtSecret: 'x'.repeat(40) }).provider, 'razorpay');
});
