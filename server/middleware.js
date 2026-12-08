import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';
import { config } from './config.js';
import { HttpError } from './errors.js';

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const signToken = (user) => jwt.sign({ sub: String(user._id) }, config.jwtSecret, { expiresIn: '7d' });

export const requireAuth = (store) =>
  asyncHandler(async (req, _res, next) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new HttpError(401, 'Please sign in to continue.');
    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      throw new HttpError(401, 'Your session has ended. Please sign in again.');
    }
    const user = await store.userById(payload.sub);
    if (!user) throw new HttpError(401, 'Please sign in to continue.');
    req.user = user;
    next();
  });

export function notFound(_req, _res, next) {
  next(new HttpError(404, 'That page does not exist.'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const fields = {};
    for (const issue of err.issues) fields[issue.path.join('.')] ??= issue.message;
    return res.status(400).json({ error: err.issues[0]?.message ?? 'Please check the form.', fields });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, details: err.details });
  if (err?.code === 11000) return res.status(409).json({ error: 'That already exists.' });
  if (err?.name === 'CastError') return res.status(400).json({ error: 'That request was not valid.' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'That request was not valid JSON.' });
  console.error(err);
  res.status(500).json({ error: config.isProd ? 'Something went wrong on our side.' : String(err?.message ?? err) });
}
