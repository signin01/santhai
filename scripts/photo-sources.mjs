// Finds and downloads one photo for the store, on Pexels or Unsplash.
//
// It tries the photo itself first. If that cannot be downloaded it tries the photo's backups (other
// free Unsplash photos of the same kind of product), one after another, and stops at the first that works.
//
// Rules this file follows:
//   - Only free photos. A paid "Unsplash+" photo is always skipped.
//   - Pexels and Unsplash files are fetched from their public picture servers. The Unsplash "download"
//     page is never used (its robots.txt asks programs to stay away).
//   - An honest user agent, a short wait between retries, and no retries for answers that cannot change
//     (such as "404 not found").
import fs from 'node:fs';
import path from 'node:path';
import { pexelsFile, siteOf, unsplashFile, unsplashPage } from '../shared/photos.js';

const AGENT = 'Mozilla/5.0 (compatible; Santhai-demo-store/1.0; a student project, not a bot farm)';
const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Reads the value of a <meta property="..." content="..."> tag.
export function metaContent(html, property) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const attr = (name) => {
      const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
      return m ? (m[1] ?? m[2]) : null;
    };
    const key = attr('property') ?? attr('name');
    const content = attr('content');
    if (key === property && content) return content.replace(/&amp;/g, '&');
  }
  return null;
}

// From an Unsplash photo page, returns the picture's address on the free picture server,
// or null for anything else (a paid Unsplash+ photo, a page that could not be read, a surprise).
export function freeUnsplashPath(html) {
  const raw = metaContent(html, 'og:image') ?? metaContent(html, 'twitter:image');
  if (!raw) return null;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  // Paid photos live on plus.unsplash.com and are named premium_photo-..., so both checks reject them.
  if (url.protocol !== 'https:' || url.hostname !== 'images.unsplash.com') return null;
  const file = url.pathname.replace(/^\//, '');
  return /^photo-[\w-]+$/.test(file) ? file : null;
}

// Does this look like a picture (and not an error page that was sent with a "200 OK")?
export function looksLikeImage(buf) {
  if (!buf || buf.length < 2000) return false;
  const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const png = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  const webp = buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP';
  return jpeg || png || webp;
}

export function createFetcher({ cacheDir, offline = false, fetchImpl = globalThis.fetch, sleep = defaultSleep, timeout = 40_000 } = {}) {
  // Asks for a web address. Retries only the kinds of trouble that can go away on their own.
  async function request(url, accept) {
    let last;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetchImpl(url, { headers: { 'user-agent': AGENT, accept }, signal: AbortSignal.timeout(timeout) });
        if (res.ok) return res;
        const err = new Error(`HTTP ${res.status}`);
        if (res.status !== 408 && res.status !== 429 && res.status < 500) {
          err.final = true; // 404, 403 and the like will not change on a retry
          throw err;
        }
        last = err;
      } catch (err) {
        if (err.final) throw err;
        last = err;
      }
      if (attempt < 3) await sleep(600 * attempt);
    }
    throw last;
  }

  async function getImage(url) {
    const res = await request(url, 'image/jpeg,image/*;q=0.8');
    const buf = Buffer.from(await res.arrayBuffer());
    if (!looksLikeImage(buf)) throw new Error('the answer was not a picture');
    return buf;
  }

  // For a photo whose stored address no longer works: read its Unsplash page to find the picture.
  async function lookUpUnsplash(id) {
    const res = await request(unsplashPage(id), 'text/html');
    const file = freeUnsplashPath(await res.text());
    if (!file) throw new Error('not a free Unsplash photo (or its page could not be read)');
    return file;
  }

  async function fetchOne(candidate) {
    const cached = path.join(cacheDir, candidate.site, `${candidate.id}.jpg`);
    if (fs.existsSync(cached)) {
      const saved = fs.readFileSync(cached);
      if (looksLikeImage(saved)) return saved;
    }
    if (offline) throw new Error('not downloaded yet');
    let buf = null;
    if (candidate.site === 'pexels') {
      buf = await getImage(pexelsFile(candidate.id, 1600));
    } else {
      if (candidate.cdn) {
        try {
          buf = await getImage(unsplashFile(candidate.cdn, 1600));
        } catch {
          buf = null; // fall through to the page lookup below
        }
      }
      if (!buf) buf = await getImage(unsplashFile(await lookUpUnsplash(candidate.id), 1600));
    }
    fs.mkdirSync(path.dirname(cached), { recursive: true });
    fs.writeFileSync(cached, buf);
    return buf;
  }

  // Returns { buf, id, site, backup }. `accept(buf)` may turn a backup down (for example when the
  // product must be on a plain background and the backup is not).
  async function download(photo, { accept } = {}) {
    const chain = [
      { id: photo.id, site: siteOf(photo), cdn: photo.cdn, backup: false },
      ...(photo.backups ?? []).map((id) => ({ id, site: 'unsplash', backup: true })),
    ];
    const problems = [];
    for (const candidate of chain) {
      try {
        const buf = await fetchOne(candidate);
        if (candidate.backup && accept && !(await accept(buf))) {
          problems.push(`${candidate.id}: not on a plain background`);
          continue;
        }
        return { buf, id: candidate.id, site: candidate.site, backup: candidate.backup };
      } catch (err) {
        problems.push(`${candidate.id}: ${err.message}`);
      }
    }
    throw new Error(problems.join('; '));
  }

  return { download };
}
