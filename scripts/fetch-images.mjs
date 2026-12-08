// Downloads the store's photographs from Pexels and Unsplash and prepares them for the site.
//
//   npm run dev          runs this first (it skips photos you already have, so it is quick after the first time)
//   npm run photos       forces every photo to be processed again
//
// For each photo it saves three things in public/photos:
//   <id>-640.jpg    small square picture for product cards
//   <id>-1200.jpg   larger square picture for the product page
//   <id>-hero.jpg   tightly cropped version for the big scenes (only for photos marked "big")
//
// If a photo cannot be downloaded, the script tries its backup photos (see shared/photos.js) and saves
// the first one that works under the same file names, so the site never notices. Which backups were used
// is written to public/photos/backups-used.json, and the Credits page reads that so the right
// photographer is credited. The downloading itself lives in scripts/photo-sources.mjs.
//
// Photos shot on a plain light background are "cut out": the background is made pure white and the
// extra empty space is trimmed, so a product sits neatly on any coloured panel. Photos with their own
// colourful background are cropped to a square instead.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PHOTOS } from '../shared/photos.js';
import { createFetcher } from './photo-sources.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'photos');
const cacheDir = path.join(root, '.cache');
const args = process.argv.slice(2);
const force = args.includes('--force');
const strict = args.includes('--strict');
const offline = args.includes('--offline');
const only = (args.find((a) => a.startsWith('--only=')) ?? '').slice(7).split(',').filter(Boolean);

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(path.join(cacheDir, 'pexels'), { recursive: true });
fs.mkdirSync(path.join(cacheDir, 'unsplash'), { recursive: true });

let sharp = null;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.warn('The image tool (sharp) is not installed, so photos will be saved as they are. Run "npm install" to fix this.');
}

const list = PHOTOS.filter((p) => !only.length || only.includes(p.id));
const wanted = (p) => [`${p.id}-640.jpg`, `${p.id}-1200.jpg`, ...(p.big ? [`${p.id}-hero.jpg`] : [])];
const done = (p) => wanted(p).every((f) => fs.existsSync(path.join(outDir, f)));
const todo = list.filter((p) => force || !done(p));

if (!todo.length) {
  console.log(`Photos: all ${list.length} are ready.`);
  process.exit(0);
}
console.log(`Photos: preparing ${todo.length} of ${list.length}${todo.length === list.length ? ' (the first run takes a few minutes)' : ''}...`);

const fetcher = createFetcher({ cacheDir, offline });

// Remembers which photos were replaced by a backup, so the Credits page can name the right photographer.
const manifestFile = path.join(outDir, 'backups-used.json');
let backupsUsed = {};
try {
  backupsUsed = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
} catch {
  backupsUsed = {};
}

// Looks at the photo's edge pixels to decide if it is a product on a plain light background.
function readEdges(raw, width, height, channels) {
  const t = Math.max(2, Math.round(Math.min(width, height) * 0.03));
  const values = [[], [], []];
  const take = (x, y) => {
    const i = (y * width + x) * channels;
    values[0].push(raw[i]);
    values[1].push(raw[i + 1]);
    values[2].push(raw[i + 2]);
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (x < t || y < t || x >= width - t || y >= height - t) take(x, y);
    }
  }
  const stats = values.map((v) => {
    v.sort((a, b) => a - b);
    const mean = v.reduce((a, b) => a + b, 0) / v.length;
    const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
    return { mean, sd, p25: v[Math.floor(v.length * 0.25)] };
  });
  return {
    background: stats.map((s) => s.p25),
    brightness: stats.reduce((a, s) => a + s.mean, 0) / 3,
    spread: stats.reduce((a, s) => a + s.sd, 0) / 3,
  };
}

// A product that is shown cut out on white only accepts a backup photo that is also on a plain light background.
async function onPlainBackground(buf) {
  const probe = await sharp(buf).rotate().removeAlpha().resize(360, 360, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  const edges = readEdges(probe.data, probe.info.width, probe.info.height, probe.info.channels);
  return edges.brightness >= 175 && edges.spread <= 28;
}

const jpeg = { quality: 84, mozjpeg: true, chromaSubsampling: '4:4:4' };

async function square(input, size, pad) {
  const inner = Math.round(size * (1 - pad * 2));
  const fitted = await sharp(input).resize(inner, inner, { fit: 'inside' }).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 3, background: '#ffffff' } })
    .composite([{ input: fitted, gravity: 'centre' }])
    .jpeg(jpeg)
    .toBuffer();
}

async function prepare(photo, buf) {
  if (!sharp) {
    for (const f of wanted(photo)) fs.writeFileSync(path.join(outDir, f), buf);
    return 'raw';
  }
  // Small copy for analysing the edges quickly.
  const probe = await sharp(buf).rotate().removeAlpha().resize(360, 360, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  const edges = readEdges(probe.data, probe.info.width, probe.info.height, probe.info.channels);
  const mode = photo.mode ?? (edges.brightness >= 175 && edges.spread <= 28 ? 'cutout' : 'scene');
  const write = (name, data) => fs.writeFileSync(path.join(outDir, name), data);

  if (mode === 'scene') {
    for (const size of [1200, 640]) {
      const out = await sharp(buf).rotate().resize(size, size, { fit: 'cover', position: sharp.strategy.attention }).jpeg(jpeg).toBuffer();
      write(`${photo.id}-${size}.jpg`, out);
    }
    if (photo.big) {
      write(`${photo.id}-hero.jpg`, await sharp(buf).rotate().resize(1600, 1600, { fit: 'inside' }).jpeg(jpeg).toBuffer());
    }
    return mode;
  }

  // Cut-out: make the background pure white, then trim the empty space around the product.
  const gains = edges.background.map((b) => Math.min(1.5, 255 / Math.max(b, 150)));
  const lifted = await sharp(buf).rotate().removeAlpha().linear(gains, [0, 0, 0]).raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = lifted.info;
  const rawOpts = { raw: { width, height, channels } };
  let subject = sharp(lifted.data, rawOpts);
  try {
    const trimmed = await sharp(lifted.data, rawOpts).trim({ background: '#ffffff', threshold: 16 }).raw().toBuffer({ resolveWithObject: true });
    const t = trimmed.info;
    const keepsEnough = t.width * t.height >= width * height * 0.08 && t.width >= 40 && t.height >= 40;
    if (keepsEnough) {
      subject = sharp(trimmed.data, { raw: { width: t.width, height: t.height, channels: t.channels } });
    }
  } catch {
    // If trimming fails the whole picture is used.
  }
  const subjectPng = await subject.png().toBuffer();
  for (const size of [1200, 640]) write(`${photo.id}-${size}.jpg`, await square(subjectPng, size, 0.07));
  if (photo.big) {
    const margin = 0.03;
    const fitted = await sharp(subjectPng).resize(1560, 1560, { fit: 'inside' }).toBuffer({ resolveWithObject: true });
    const w = fitted.info.width;
    const h = fitted.info.height;
    const m = Math.round(Math.max(w, h) * margin);
    write(
      `${photo.id}-hero.jpg`,
      await sharp(fitted.data).extend({ top: m, bottom: m, left: m, right: m, background: '#ffffff' }).jpeg(jpeg).toBuffer(),
    );
  }
  return mode;
}

const failed = [];
const modes = { cutout: 0, scene: 0, raw: 0 };
let finished = 0;
let succeeded = 0;
let usedBackup = 0;
let networkFailures = 0;
let stop = false;
const queue = [...todo];

async function worker() {
  while (queue.length && !stop) {
    const photo = queue.shift();
    try {
      const got = await fetcher.download(photo, { accept: sharp && photo.mode === 'cutout' ? onPlainBackground : undefined });
      const mode = await prepare(photo, got.buf);
      modes[mode] += 1;
      succeeded += 1;
      networkFailures = 0;
      if (got.backup) {
        backupsUsed[photo.id] = got.id;
        usedBackup += 1;
      } else {
        delete backupsUsed[photo.id];
      }
    } catch (err) {
      // The downloader's message already starts with the photo's number and lists every photo it tried.
      failed.push({ id: photo.id, why: err.message.startsWith(`${photo.id}:`) ? err.message : `${photo.id}: ${err.message}` });
      networkFailures += 1;
      // Several failures in a row, with nothing saved yet, almost always mean there is no internet connection.
      if (networkFailures >= 6 && succeeded === 0) stop = true;
    }
    finished += 1;
    if (finished % 10 === 0 || finished === todo.length) console.log(`  ${finished} of ${todo.length}`);
  }
}
await Promise.all(Array.from({ length: 4 }, worker));

const notTried = queue.length;
console.log(`Photos: ${succeeded} ready (${modes.cutout} on plain backgrounds, ${modes.scene} with their own backgrounds).`);
if (usedBackup) console.log(`Photos: ${usedBackup} could not be downloaded as planned, so a backup photo is used for them.`);

// Keep the list of backups tidy: only photos that exist, in a steady order.
const ids = new Set(PHOTOS.map((p) => p.id));
const tidy = Object.fromEntries(Object.entries(backupsUsed).filter(([id]) => ids.has(id)).sort(([a], [b]) => a.localeCompare(b)));
if (Object.keys(tidy).length) fs.writeFileSync(manifestFile, `${JSON.stringify(tidy, null, 2)}\n`);
else fs.rmSync(manifestFile, { force: true });
if (failed.length || notTried) {
  const examples = failed.slice(0, 3).map((f) => f.why).join(' | ');
  console.warn(`Photos: ${failed.length + notTried} could not be downloaded${examples ? ` (${examples}${failed.length > 3 ? '; ...' : ''})` : ''}.`);
  console.warn('  Those products show a grey placeholder for now. Check your internet connection and run "npm run photos" to try again.');
  if (strict) process.exit(1);
}
