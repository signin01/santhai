// Checks the photo list and the photo downloader without using the internet:  npm test
// The downloader is given a pretend web (a list of answers), so nothing is really downloaded.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PHOTOS, photoPage, pexelsFile, unsplashFile, unsplashPage } from '../shared/photos.js';
import { createFetcher, freeUnsplashPath, looksLikeImage, metaContent } from '../scripts/photo-sources.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'santhai-photos-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

// ---------- the photo list ----------

test('photo list is well formed', () => {
  const unsplashId = /^[A-Za-z0-9_-]{11}$/;
  const main = new Set();
  const backups = [];
  for (const p of PHOTOS) {
    assert.ok(!main.has(p.id), `photo ${p.id} is listed twice`);
    main.add(p.id);
    assert.ok(['cutout', 'scene'].includes(p.mode), `photo ${p.id} needs mode cutout or scene`);
    assert.ok(p.by && p.by.length > 1, `photo ${p.id} needs a photographer`);
    const site = p.site ?? 'pexels';
    assert.ok(['pexels', 'unsplash'].includes(site), `photo ${p.id} has an unknown site`);
    if (site === 'pexels') {
      assert.match(p.id, /^\d+$/, `Pexels photo ${p.id} should be a number`);
      assert.equal(p.cdn, undefined, `Pexels photo ${p.id} does not need a cdn`);
    } else {
      assert.match(p.id, unsplashId, `Unsplash photo ${p.id} should be 11 letters, digits, - or _`);
      // Only the free picture server. Paid Unsplash+ pictures are named premium_photo-... and are never allowed.
      assert.match(p.cdn, /^photo-\d{10,13}-[0-9a-f]{12}$/, `Unsplash photo ${p.id} has a strange cdn "${p.cdn}"`);
      assert.ok(!/premium/i.test(p.cdn), `Unsplash photo ${p.id} must not be a paid Unsplash+ photo`);
    }
    for (const b of p.backups ?? []) {
      assert.match(b, unsplashId, `backup ${b} of ${p.id} should be an Unsplash id`);
      backups.push(b);
    }
  }
  assert.equal(new Set(backups).size, backups.length, 'a backup photo is used for two different products');
  assert.deepEqual(backups.filter((b) => main.has(b)), [], 'a backup photo is also a main photo');
});

test('photo addresses', () => {
  assert.equal(pexelsFile('123', 640), 'https://images.pexels.com/photos/123/pexels-photo-123.jpeg?auto=compress&cs=tinysrgb&w=640');
  assert.ok(unsplashFile('photo-1700000000000-aaaaaaaaaaaa', 1600).startsWith('https://images.unsplash.com/photo-1700000000000-aaaaaaaaaaaa?'));
  assert.equal(unsplashPage('abcdefghijk'), 'https://unsplash.com/photos/abcdefghijk');
  assert.equal(photoPage({ id: '55' }), 'https://www.pexels.com/photo/55/');
  assert.equal(photoPage({ id: 'abcdefghijk', site: 'unsplash' }), 'https://unsplash.com/photos/abcdefghijk');
});

// ---------- reading Unsplash pages ----------

const page = (meta) => `<html><head><title>x</title>${meta}</head><body></body></html>`;

test('only free Unsplash pictures are accepted from a page', () => {
  const free = 'https://images.unsplash.com/photo-1700000000000-aaaaaaaaaaaa?ixlib=rb-4.1.0&amp;q=85&amp;w=1200';
  assert.equal(freeUnsplashPath(page(`<meta property="og:image" content="${free}">`)), 'photo-1700000000000-aaaaaaaaaaaa');
  assert.equal(freeUnsplashPath(page(`<meta content="${free}" property="og:image" />`)), 'photo-1700000000000-aaaaaaaaaaaa', 'attribute order should not matter');
  assert.equal(freeUnsplashPath(page(`<meta name="twitter:image" content="${free}">`)), 'photo-1700000000000-aaaaaaaaaaaa');
  // Paid photos: different server, and a name that starts with premium_photo.
  assert.equal(freeUnsplashPath(page('<meta property="og:image" content="https://plus.unsplash.com/premium_photo-1700000000000-abcdef123456?w=1200">')), null);
  assert.equal(freeUnsplashPath(page('<meta property="og:image" content="https://images.unsplash.com/premium_photo-1700000000000-abcdef123456?w=1200">')), null);
  // Anything else.
  assert.equal(freeUnsplashPath(page('<meta property="og:image" content="http://images.unsplash.com/photo-1700000000000-aaaaaaaaaaaa">')), null);
  assert.equal(freeUnsplashPath(page('<meta property="og:image" content="https://evil.example.com/photo-1700000000000-aaaaaaaaaaaa">')), null);
  assert.equal(freeUnsplashPath(page('<meta property="og:image" content="not a web address">')), null);
  assert.equal(freeUnsplashPath(page('')), null);
  assert.equal(metaContent(page('<meta property="og:title" content="Hello &amp; welcome">'), 'og:title'), 'Hello & welcome');
});

test('a picture is told apart from an error page', () => {
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(3000)]);
  const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(3000)]);
  assert.equal(looksLikeImage(jpeg), true);
  assert.equal(looksLikeImage(png), true);
  assert.equal(looksLikeImage(Buffer.from('<html>Access denied</html>'.padEnd(3000, ' '))), false);
  assert.equal(looksLikeImage(Buffer.from([0xff, 0xd8, 0xff])), false);
});

// ---------- the downloader, with a pretend web ----------

const jpeg = (tag) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(tag), Buffer.alloc(3000, 7)]);
const tagOf = (buf) => buf.toString('latin1', 4, 8);
const freePage = (file) => page(`<meta property="og:image" content="https://images.unsplash.com/${file}?ixlib=rb-4.1.0&amp;q=85&amp;w=1200">`);
const premiumPage = page('<meta property="og:image" content="https://plus.unsplash.com/premium_photo-1700000000000-abcdef123456?w=1200">');

// routes: [ (url) => boolean, answer ]. Anything not listed answers "404 not found".
function pretendWeb(routes) {
  const seen = [];
  const fetchImpl = async (input) => {
    const url = new URL(input);
    seen.push(`${url.hostname}${url.pathname}`);
    const hit = routes.find(([matches]) => matches(url));
    if (!hit) return new Response('not found', { status: 404 });
    const answer = hit[1];
    return new Response(answer.body ?? null, { status: answer.status ?? 200 });
  };
  return { fetchImpl, seen };
}
const at = (host, pathname) => (url) => url.hostname === host && url.pathname === pathname;
let counter = 0;
const newFetcher = (web, extra = {}) => createFetcher({ cacheDir: fs.mkdtempSync(path.join(tmp, `c${counter++}-`)), fetchImpl: web.fetchImpl, sleep: async () => {}, ...extra });

test('the photo itself is used when it downloads', async () => {
  const web = pretendWeb([[at('images.pexels.com', '/photos/111/pexels-photo-111.jpeg'), { body: jpeg('main') }]]);
  const got = await newFetcher(web).download({ id: '111', mode: 'scene', backups: ['AAAAAAAAAAA'] });
  assert.equal(got.backup, false);
  assert.equal(got.id, '111');
  assert.equal(tagOf(got.buf), 'main');
  assert.deepEqual(web.seen, ['images.pexels.com/photos/111/pexels-photo-111.jpeg']);
});

test('a missing photo is replaced by its first working backup, and "not found" is not retried', async () => {
  const web = pretendWeb([
    [at('unsplash.com', '/photos/AAAAAAAAAAA'), { body: freePage('photo-1700000000000-aaaaaaaaaaaa') }],
    [at('images.unsplash.com', '/photo-1700000000000-aaaaaaaaaaaa'), { body: jpeg('back') }],
  ]);
  const got = await newFetcher(web).download({ id: '222', mode: 'scene', backups: ['AAAAAAAAAAA'] });
  assert.equal(got.backup, true);
  assert.equal(got.id, 'AAAAAAAAAAA');
  assert.equal(tagOf(got.buf), 'back');
  assert.equal(web.seen.filter((s) => s.startsWith('images.pexels.com')).length, 1, 'a 404 will not change, so it should be asked once');
});

test('a paid Unsplash+ backup is skipped and never downloaded', async () => {
  const web = pretendWeb([
    [at('unsplash.com', '/photos/PPPPPPPPPPP'), { body: premiumPage }],
    [at('unsplash.com', '/photos/BBBBBBBBBBB'), { body: freePage('photo-1700000000002-cccccccccccc') }],
    [at('images.unsplash.com', '/photo-1700000000002-cccccccccccc'), { body: jpeg('free') }],
    [(url) => url.hostname === 'plus.unsplash.com', { body: jpeg('paid') }],
  ]);
  const got = await newFetcher(web).download({ id: '333', mode: 'scene', backups: ['PPPPPPPPPPP', 'BBBBBBBBBBB'] });
  assert.equal(got.id, 'BBBBBBBBBBB');
  assert.equal(tagOf(got.buf), 'free');
  assert.ok(!web.seen.some((s) => s.startsWith('plus.unsplash.com')), 'must never ask the paid picture server');
});

test('an Unsplash photo uses its stored address, or finds it again from its page', async () => {
  const cdn = 'photo-1700000000003-dddddddddddd';
  const direct = pretendWeb([[at('images.unsplash.com', `/${cdn}`), { body: jpeg('cdn1') }]]);
  const a = await newFetcher(direct).download({ id: 'UUUUUUUUUUU', site: 'unsplash', cdn, mode: 'scene' });
  assert.equal(tagOf(a.buf), 'cdn1');
  assert.ok(!direct.seen.some((s) => s.startsWith('unsplash.com')), 'no page lookup is needed when the stored address works');

  const moved = pretendWeb([
    [at('unsplash.com', '/photos/UUUUUUUUUUU'), { body: freePage('photo-1700000000004-eeeeeeeeeeee') }],
    [at('images.unsplash.com', '/photo-1700000000004-eeeeeeeeeeee'), { body: jpeg('cdn2') }],
  ]);
  const b = await newFetcher(moved).download({ id: 'UUUUUUUUUUU', site: 'unsplash', cdn, mode: 'scene' });
  assert.equal(b.backup, false, 'finding the same photo again is not a backup');
  assert.equal(tagOf(b.buf), 'cdn2');
});

test('a backup that is not on a plain background is turned down for a cut-out product', async () => {
  const web = pretendWeb([
    [at('unsplash.com', '/photos/AAAAAAAAAAA'), { body: freePage('photo-1700000000005-ffffffffffff') }],
    [at('images.unsplash.com', '/photo-1700000000005-ffffffffffff'), { body: jpeg('busy') }],
    [at('unsplash.com', '/photos/BBBBBBBBBBB'), { body: freePage('photo-1700000000006-aaaaaaaaaaab') }],
    [at('images.unsplash.com', '/photo-1700000000006-aaaaaaaaaaab'), { body: jpeg('flat') }],
  ]);
  const got = await newFetcher(web).download({ id: '444', mode: 'cutout', backups: ['AAAAAAAAAAA', 'BBBBBBBBBBB'] }, { accept: async (buf) => tagOf(buf) === 'flat' });
  assert.equal(got.id, 'BBBBBBBBBBB');
});

test('server trouble is retried a few times, and an error page is not mistaken for a picture', async () => {
  let hits = 0;
  const flaky = {
    fetchImpl: async () => {
      hits += 1;
      return hits < 3 ? new Response('busy', { status: 503 }) : new Response(jpeg('late'), { status: 200 });
    },
  };
  const got = await newFetcher(flaky).download({ id: '555', mode: 'scene' });
  assert.equal(tagOf(got.buf), 'late');
  assert.equal(hits, 3);

  const blocked = pretendWeb([[at('images.pexels.com', '/photos/666/pexels-photo-666.jpeg'), { body: `<html>Please verify you are human</html>`.padEnd(3000, ' ') }]]);
  await assert.rejects(newFetcher(blocked).download({ id: '666', mode: 'scene' }), /not a picture/);
});

test('when nothing works the error names every photo that was tried', async () => {
  const web = pretendWeb([[at('unsplash.com', '/photos/PPPPPPPPPPP'), { body: premiumPage }]]);
  await assert.rejects(newFetcher(web).download({ id: '777', mode: 'scene', backups: ['PPPPPPPPPPP', 'ZZZZZZZZZZZ'] }), (err) => {
    assert.match(err.message, /777: HTTP 404/);
    assert.match(err.message, /PPPPPPPPPPP: not a free Unsplash photo/);
    assert.match(err.message, /ZZZZZZZZZZZ: HTTP 404/);
    return true;
  });
});

test('saved photos are reused, and offline mode never touches the internet', async () => {
  const cacheDir = fs.mkdtempSync(path.join(tmp, 'cache-'));
  const web = pretendWeb([[at('images.pexels.com', '/photos/888/pexels-photo-888.jpeg'), { body: jpeg('once') }]]);
  const online = createFetcher({ cacheDir, fetchImpl: web.fetchImpl, sleep: async () => {} });
  await online.download({ id: '888', mode: 'scene' });
  await online.download({ id: '888', mode: 'scene' });
  assert.equal(web.seen.length, 1, 'the second request should come from the saved copy');

  const none = pretendWeb([]);
  const offline = createFetcher({ cacheDir, offline: true, fetchImpl: none.fetchImpl });
  assert.equal(tagOf((await offline.download({ id: '888', mode: 'scene' })).buf), 'once');
  await assert.rejects(offline.download({ id: '999', mode: 'scene' }), /not downloaded yet/);
  assert.equal(none.seen.length, 0);
});
