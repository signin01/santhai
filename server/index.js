import { config } from './config.js';
import { openStore } from './store/index.js';
import { createApp } from './app.js';

const store = await openStore(config);
const app = createApp(store);

const server = app.listen(config.port, () => {
  console.log(`Santhai API is ready on http://localhost:${config.port} (data: ${store.kind === 'atlas' ? 'MongoDB Atlas' : 'local file'})`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${config.port} is already in use. Close the other program using it, or set PORT in .env to another number.`);
    process.exit(1);
  }
  throw err;
});

// Online payments that nobody finishes are closed after a while, and their items go back on the shelf.
setInterval(() => {
  store.expireStale().catch((err) => console.error('Could not release unpaid orders:', err.message));
}, 60_000).unref();

const stop = async () => {
  server.close();
  await store.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
