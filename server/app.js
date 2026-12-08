import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { errorHandler, notFound } from './middleware.js';
import { createGateway } from './payments/index.js';
import { createRoutes } from './routes.js';

// Razorpay's payment window is a script and a frame from Razorpay, so when it is switched on the built site may load those.
function helmetOptions(gateway) {
  if (gateway.provider !== 'razorpay') return {};
  return {
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'script-src': ["'self'", 'https://checkout.razorpay.com'],
        'frame-src': ["'self'", 'https://api.razorpay.com', 'https://checkout.razorpay.com'],
        'connect-src': ["'self'", 'https://api.razorpay.com', 'https://lumberjack.razorpay.com'],
        'img-src': ["'self'", 'data:', 'https://*.razorpay.com'],
      },
    },
  };
}

export function createApp(store, { quiet = false, gateway = createGateway(config) } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet(helmetOptions(gateway)));
  app.use(cors({ origin: config.clientUrl }));
  app.use(express.json({ limit: '50kb' }));
  if (!quiet && !config.isProd) app.use(morgan('dev'));

  app.use('/api', rateLimit({ windowMs: 60_000, limit: 600, standardHeaders: true, legacyHeaders: false }));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, limit: 40, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Please wait a few minutes and try again.' } }));
  app.use('/api', createRoutes(store, gateway));
  app.use('/api', notFound);

  // When the site has been built (npm run build), this server also serves it.
  const index = path.join(config.distDir, 'index.html');
  if (fs.existsSync(index)) {
    app.use(express.static(config.distDir, { maxAge: '7d', index: false }));
    app.get('*', (_req, res) => res.sendFile(index));
  }

  app.use(errorHandler);
  return app;
}
