// Creates your ".env" file by asking a few questions:   npm run setup
//
// It asks for the MongoDB Atlas connection string, adds a fresh random login secret, saves everything
// in ".env" and then checks that the database answers. The .env file stays on your computer: it is
// ignored by git and never sent anywhere.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const envFile = path.join(root, '.env');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
// Reading through an iterator keeps every line even when several are pasted at once.
const incoming = rl[Symbol.asyncIterator]();
const ask = async (question) => {
  rl.setPrompt(question);
  rl.prompt();
  const { value, done } = await incoming.next();
  return done ? '' : String(value).trim();
};
const finish = (code = 0) => {
  rl.close();
  process.exit(code);
};

console.log('\nSanthai setup\n');

if (fs.existsSync(envFile)) {
  const answer = (await ask('A .env file already exists. Replace it? (y/N) ')).toLowerCase();
  if (answer !== 'y' && answer !== 'yes') {
    console.log('Nothing was changed.');
    finish();
  }
}

console.log('To use MongoDB Atlas: open your cluster, click Connect, then Drivers, and copy the connection string.');
console.log('It starts with mongodb+srv://');
console.log('To skip this and use the built-in local store instead, just press Enter.\n');

let uri = await ask('Connection string: ');

if (uri) {
  // Atlas shows the string with placeholders such as <db_password>. Fill them in for the person.
  const placeholders = [...new Set(uri.match(/<[^<>]+>/g) ?? [])];
  for (const holder of placeholders) {
    const label = /pass/i.test(holder) ? 'Your Atlas database password' : `Value for ${holder}`;
    const value = await ask(`${label}: `);
    uri = uri.split(holder).join(encodeURIComponent(value));
  }
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    console.log('\nThat does not look like a MongoDB connection string (it should start with mongodb+srv://). Nothing was saved. Run "npm run setup" to try again.');
    finish(1);
  }
}

const lines = [
  '# Created by "npm run setup". This file is private to your computer. Do not share it or upload it.',
  uri ? `MONGODB_URI=${uri}` : '# MONGODB_URI is empty, so the shop uses the built-in local store.',
  `JWT_SECRET=${crypto.randomBytes(32).toString('hex')}`,
  'PORT=5000',
  'CLIENT_URL=http://localhost:5173',
  '',
];
fs.writeFileSync(envFile, lines.join('\n'), { mode: 0o600 });
console.log('\nSaved .env');

if (!uri) {
  console.log('The shop will use the local store. Start it with: npm run dev');
  finish();
}

console.log('Checking the database...\n');
const check = spawnSync(process.execPath, [path.join(root, 'server', 'check-db.js')], { stdio: 'inherit', cwd: root });
rl.close();
if (check.status === 0) {
  console.log('\nAll set. Start the shop with: npm run dev');
} else {
  console.log('\nThe shop still works without Atlas (it uses the local store), so you can start it with: npm run dev');
  console.log('To try the connection again later, run: npm run check:db');
}
