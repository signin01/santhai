import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { HttpError } from './errors.js';
import { asyncHandler, requireAuth, signToken } from './middleware.js';
import { DECLINES } from './payments/demo.js';
import { publicUser } from './store/store.js';

const noEmpty = (query) => Object.fromEntries(Object.entries(query).filter(([, v]) => v !== '' && v != null));

const searchSchema = z.object({
  q: z.string().trim().max(80).optional(),
  department: z.string().max(40).optional(),
  category: z.string().max(60).optional(),
  brand: z.string().max(400).optional(),
  min: z.coerce.number().min(0).optional(),
  max: z.coerce.number().min(0).optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
  deal: z.enum(['1', 'true']).optional(),
  inStock: z.enum(['1', 'true']).optional(),
  sort: z.string().max(20).optional(),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(150).default(24),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(120),
  password: z.string().min(8, 'Use at least 8 characters for the password.').max(100),
});
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.').max(100),
});

const orderSchema = z.object({
  items: z
    .array(z.object({ slug: z.string().min(1).max(120), qty: z.number().int().min(1).max(10) }))
    .min(1, 'Your cart is empty.')
    .max(30),
  address: z.object({
    name: z.string().trim().min(2, 'Enter the name for delivery.').max(80),
    phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit mobile number.'),
    line1: z.string().trim().min(3, 'Enter the house number and street.').max(120),
    line2: z.string().trim().max(120).optional().default(''),
    city: z.string().trim().min(2, 'Enter the city.').max(60),
    state: z.string().trim().min(2, 'Enter the state.').max(60),
    pincode: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit pincode.'),
  }),
  paymentMethod: z.enum(['cod', 'upi', 'card', 'netbanking', 'wallet']),
});

const authorizeSchema = z.object({ scenario: z.enum(['success', ...Object.keys(DECLINES)]) });
const verifySchema = z.object({
  paymentId: z.string().trim().min(8).max(64),
  signature: z.string().trim().min(16).max(200),
});

const reviewSchema = z.object({
  rating: z.number().int().min(1, 'Pick a star rating.').max(5),
  title: z.string().trim().max(80).optional().default(''),
  body: z.string().trim().max(1000).optional().default(''),
});

export function createRoutes(store, gateway) {
  const router = Router();
  const auth = requireAuth(store);

  router.get('/health', (_req, res) => res.json({ ok: true, database: store.kind === 'atlas' ? 'MongoDB Atlas' : 'local file' }));

  // ----- Catalogue -----
  router.get(
    '/departments',
    asyncHandler(async (_req, res) => res.json({ departments: await store.departments() })),
  );

  router.get(
    '/products',
    asyncHandler(async (req, res) => {
      const p = searchSchema.parse(noEmpty(req.query));
      const result = await store.search({
        ...p,
        brand: p.brand ? p.brand.split(',').map((b) => b.trim()).filter(Boolean) : undefined,
        deal: !!p.deal,
        inStock: !!p.inStock,
      });
      res.json(result);
    }),
  );

  router.get(
    '/products/by-slugs',
    asyncHandler(async (req, res) => {
      const slugs = String(req.query.slugs ?? '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 40);
      res.json({ items: await store.productsBySlugs(slugs) });
    }),
  );

  router.get(
    '/products/:slug',
    asyncHandler(async (req, res) => {
      const product = await store.productBySlug(req.params.slug);
      if (!product) throw new HttpError(404, 'We could not find that product.');
      res.json({ product, related: await store.related(product, 8) });
    }),
  );

  router.get(
    '/suggest',
    asyncHandler(async (req, res) => res.json(await store.suggest(String(req.query.q ?? '').slice(0, 80)))),
  );

  // ----- Reviews -----
  router.get(
    '/products/:slug/reviews',
    asyncHandler(async (req, res) => res.json({ reviews: await store.reviewsFor(req.params.slug) })),
  );
  router.post(
    '/products/:slug/reviews',
    auth,
    asyncHandler(async (req, res) => {
      const body = reviewSchema.parse(req.body);
      res.status(201).json({ reviews: await store.saveReview(req.user, req.params.slug, body) });
    }),
  );

  // ----- Accounts -----
  router.post(
    '/auth/register',
    asyncHandler(async (req, res) => {
      const { name, email, password } = registerSchema.parse(req.body);
      const user = await store.createUser({ name, email, passwordHash: await bcrypt.hash(password, 10) });
      res.status(201).json({ token: signToken(user), user: publicUser(user) });
    }),
  );
  router.post(
    '/auth/login',
    asyncHandler(async (req, res) => {
      const { email, password } = loginSchema.parse(req.body);
      const user = await store.userByEmail(email);
      const ok = user && (await bcrypt.compare(password, user.passwordHash));
      if (!ok) throw new HttpError(401, 'That email and password do not match.');
      res.json({ token: signToken(user), user: publicUser(user) });
    }),
  );
  router.get('/auth/me', auth, (req, res) => res.json({ user: publicUser(req.user) }));

  // ----- Orders -----
  // Pay on delivery comes back as a placed order. An online payment comes back as a pending order plus a payment
  // session: the browser pays in the gateway's window, then asks us to verify the result (below).
  router.post(
    '/orders',
    auth,
    asyncHandler(async (req, res) => {
      const body = orderSchema.parse(req.body);
      const { order, session } = await store.createOrder(req.user, body, gateway);
      res.status(201).json({ order, payment: session });
    }),
  );
  router.get(
    '/orders',
    auth,
    asyncHandler(async (req, res) => res.json({ orders: await store.ordersFor(req.user._id) })),
  );
  router.get(
    '/orders/:id',
    auth,
    asyncHandler(async (req, res) => {
      const order = await store.orderFor(req.user._id, req.params.id);
      if (!order) throw new HttpError(404, 'We could not find that order.');
      res.json({ order });
    }),
  );

  // ----- Payments -----
  // The built-in test gateway's window asks for a result here. Real gateways (Razorpay) never use this route.
  router.post(
    '/orders/:id/payment/test-authorize',
    auth,
    asyncHandler(async (req, res) => {
      if (gateway.provider !== 'demo') throw new HttpError(404, 'That page does not exist.');
      const { scenario } = authorizeSchema.parse(req.body);
      const order = await store.pendingOrderDoc(req.user, req.params.id);
      const result = gateway.authorize({ order, scenario });
      if (!result.ok) return res.status(402).json({ error: result.message, code: result.code });
      res.json({ paymentId: result.paymentId, signature: result.signature });
    }),
  );
  router.post(
    '/orders/:id/payment/verify',
    auth,
    asyncHandler(async (req, res) => {
      const body = verifySchema.parse(req.body);
      res.json({ order: await store.verifyPayment(req.user, req.params.id, body, gateway) });
    }),
  );
  router.post(
    '/orders/:id/payment/cancel',
    auth,
    asyncHandler(async (req, res) => res.json({ order: await store.cancelPayment(req.user, req.params.id) })),
  );

  return router;
}
