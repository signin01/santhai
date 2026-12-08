// Runs the shop's server as a Vercel function (api/index.js hands every /api request to this).
//
// Vercel keeps no files between requests and may run several copies of the server at once, so this
// version needs MongoDB Atlas and one fixed JWT_SECRET. It also gets ready on the first request instead
// of at start-up, and a missing setting is answered with a clear message instead of a crash.
import express from 'express';

const WHERE = 'In Vercel open your project, then Settings and Environment Variables';

// What is still missing in the Vercel settings, as a sentence a person can act on ('' when all is well).
export function setupProblem(env = process.env) {
  const lacking = [];
  if (!(env.MONGODB_URI || '').trim()) lacking.push('MONGODB_URI (your MongoDB Atlas link)');
  if (!env.JWT_SECRET) lacking.push('JWT_SECRET (a long random text)');
  if (lacking.length) return `The shop server is not set up yet. ${WHERE}, add ${lacking.join(' and ')}, then redeploy.`;
  if (env.JWT_SECRET.length < 32) return `JWT_SECRET is too short. ${WHERE}, use at least 32 characters, then redeploy.`;
  return '';
}

// Turns a connection error into a sentence a person can act on, without ever repeating the database link.
export function explainAtlasError(err) {
  const text = String(err?.message ?? err);
  if (/bad auth|authentication failed/i.test(text)) {
    return 'Atlas rejected the username or password in MONGODB_URI. Check the database user in Atlas (Database Access), fix the setting in Vercel, then redeploy.';
  }
  if (/ENOTFOUND|querySrv|EAI_AGAIN/i.test(text)) {
    return 'The Atlas address in MONGODB_URI was not found. Copy the link again from Atlas (Connect, then Drivers), update it in Vercel, then redeploy.';
  }
  if (/timed out|ReplicaSetNoPrimary|ECONNREFUSED|ETIMEDOUT|Server selection/i.test(text)) {
    return 'Atlas did not answer. In Atlas open Network Access and allow access from anywhere (0.0.0.0/0), because Vercel does not use one fixed address.';
  }
  return `The database could not be reached. ${text.replace(/mongodb(\+srv)?:\/\/[^\s]+/gi, 'mongodb://***')}`;
}

async function connectAtlas(config) {
  const { createMongoDriver } = await import('./store/mongo-driver.js');
  const { Store } = await import('./store/store.js');
  const store = new Store(await createMongoDriver(config.mongoUri));
  await store.init();
  return store;
}

// `connect` and `clock` can be replaced, which is how the tests run this without Atlas.
export function createServerlessApp({ connect = connectAtlas, clock = Date.now } = {}) {
  const shell = express();
  shell.disable('x-powered-by');

  // The server is prepared once per running copy. Requests that arrive while it is starting share that start-up.
  let starting = null;
  const prepare = () => {
    starting ??= (async () => {
      const { config } = await import('./config.js');
      const { createApp } = await import('./app.js');
      const store = await connect(config);
      return { app: createApp(store), store };
    })().catch((err) => {
      starting = null; // the next request tries again
      throw err;
    });
    return starting;
  };

  const answer = (res, status, message) => res.status(status).set('Cache-Control', 'no-store').json({ error: message });
  let lastSweep = 0;

  shell.use((req, res, next) => {
    // Vercel can read the body before this code sees the request. When it has, tell express.json() to use
    // that copy instead of waiting for data that has already gone by.
    if (req.readableEnded) {
      try {
        if (req.body !== undefined) req._body = true;
      } catch {
        // A body that cannot be read is left to the normal error handling.
      }
    }

    const problem = setupProblem();
    if (problem) return answer(res, 503, problem);

    return prepare().then(
      ({ app, store }) => {
        try {
          // There is no background timer on Vercel, so unpaid orders are released here, at most once a minute.
          if (clock() - lastSweep > 60_000) {
            lastSweep = clock();
            store.expireStale().catch((err) => console.error('Could not release unpaid orders:', err.message));
          }
          app(req, res, next);
        } catch (err) {
          next(err);
        }
      },
      (err) => {
        const why = explainAtlasError(err);
        console.error('The shop server could not start.', err?.name ?? '', why);
        answer(res, 503, why);
      },
    );
  });

  return shell;
}
