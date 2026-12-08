import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { keysFromEnv } from './payments/razorpay.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const isProd = process.env.NODE_ENV === 'production';

if (isProd && !process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Add a long random value to your .env file before running in production.');
  process.exit(1);
}

// In development a missing secret is replaced by a random one that is saved next to the local data,
// so people stay signed in when the server restarts.
function developmentSecret() {
  const file = path.join(here, '.data', 'jwt-secret.txt');
  try {
    const saved = fs.readFileSync(file, 'utf8').trim();
    if (saved.length >= 32) return saved;
  } catch {
    // No saved secret yet.
  }
  const fresh = crypto.randomBytes(32).toString('hex');
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, fresh);
  } catch {
    // If it cannot be saved the secret simply lasts until the next restart.
  }
  return fresh;
}

export const config = {
  isProd,
  port: Number(process.env.PORT || 5000),
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: process.env.JWT_SECRET || developmentSecret(),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  // Optional Razorpay TEST keys. Without them the built-in test gateway is used.
  razorpay: keysFromEnv(process.env),
  dataFile: path.join(here, '.data', 'store.json'),
  distDir: path.join(here, '..', 'dist'),
};
