import { createFileDriver } from './file-driver.js';
import { Store } from './store.js';

// Turns a connection error into a sentence a person can act on.
export function explainMongoError(err) {
  const text = String(err?.message ?? err);
  if (/bad auth|authentication failed/i.test(text)) {
    return 'Atlas rejected the username or password. In Atlas open Database Access, check the user, and reset its password if needed. Then update MONGODB_URI in the .env file.';
  }
  if (/ENOTFOUND|querySrv|EAI_AGAIN/i.test(text)) {
    return 'The cluster address could not be found. Check your internet connection and the host name in MONGODB_URI.';
  }
  if (/timed out|ReplicaSetNoPrimary|ECONNREFUSED|ETIMEDOUT|Server selection/i.test(text)) {
    return 'Atlas did not answer. In Atlas open Network Access and add your current IP address (or 0.0.0.0/0 while testing).';
  }
  return text.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb://***');
}

export async function openStore(config, { log = console } = {}) {
  if (config.mongoUri) {
    try {
      const { createMongoDriver } = await import('./mongo-driver.js');
      const store = new Store(await createMongoDriver(config.mongoUri));
      await store.init();
      log.log('Connected to MongoDB Atlas.');
      return store;
    } catch (err) {
      log.warn('\nCould not connect to MongoDB Atlas.');
      log.warn(`  ${explainMongoError(err)}`);
      log.warn('  The shop is running from a local file for now, so you can keep working.\n');
    }
  } else {
    log.log('No MONGODB_URI in .env, so the shop is using a local file instead of MongoDB.');
  }
  const store = new Store(createFileDriver(config.dataFile));
  await store.init();
  return store;
}
