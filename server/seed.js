// Loads the sample catalogue into the database. The server also does this on start-up,
// so you only need this to reset prices and stock:  npm run seed -- --reset
import { config } from './config.js';
import { openStore } from './store/index.js';

const store = await openStore(config);
if (process.argv.includes('--reset')) {
  const { products } = await import('./data/catalog.js');
  const d = store.d;
  await d.bulkUpsert('products', 'slug', products, { keepOnUpdate: [] });
  await d.prune('products', 'slug', products.map((p) => p.slug));
  console.log('Prices, ratings and stock were reset to the sample values.');
}
const { total } = await store.search({ limit: 1 });
console.log(`The ${store.kind === 'atlas' ? 'MongoDB Atlas' : 'local file'} store has ${total} products.`);
await store.close();
