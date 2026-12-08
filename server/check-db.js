// A quick health check for the database connection:  npm run check:db
import { config } from './config.js';
import { openStore } from './store/index.js';

const store = await openStore(config);
if (store.kind !== 'atlas') {
  console.log('\nResult: NOT connected to MongoDB Atlas (see the message above).');
  await store.close();
  process.exit(1);
}
const { total, facets } = await store.search({ limit: 1 });
console.log(`\nResult: connected to MongoDB Atlas. ${total} products in ${facets.categories.length} categories.`);
await store.close();
