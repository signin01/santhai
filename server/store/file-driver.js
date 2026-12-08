// A small stand-in for MongoDB that keeps everything in one JSON file.
// The shop uses it when MongoDB Atlas cannot be reached, so the site still works while you fix the connection.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Query } from 'mingo';

const newId = () => crypto.randomBytes(12).toString('hex');
const clone = (v) => (v === undefined ? v : structuredClone(v));

function compare(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

function sortDocs(docs, spec) {
  const keys = Object.entries(spec);
  return docs.sort((x, y) => {
    for (const [key, dir] of keys) {
      const c = compare(x[key], y[key]);
      if (c) return c * dir;
    }
    return 0;
  });
}

export function createFileDriver(file) {
  const data = { products: [], users: [], orders: [], reviews: [] };
  let timer = null;

  const flush = () => {
    clearTimeout(timer);
    timer = null;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data));
    fs.renameSync(tmp, file);
  };
  const save = () => {
    if (!timer) timer = setTimeout(flush, 80);
  };
  const table = (name) => {
    if (!data[name]) throw new Error(`Unknown collection: ${name}`);
    return data[name];
  };
  const matcher = (filter) => {
    const q = new Query(filter ?? {});
    return (doc) => q.test(doc);
  };

  return {
    kind: 'file',
    file,

    async init() {
      if (fs.existsSync(file)) {
        try {
          Object.assign(data, JSON.parse(fs.readFileSync(file, 'utf8')));
        } catch {
          // A damaged file is replaced by a fresh one.
        }
      }
    },

    async find(coll, filter = {}, { sort, skip = 0, limit, fields } = {}) {
      let docs = table(coll).filter(matcher(filter));
      if (sort) docs = sortDocs(docs.slice(), sort);
      if (skip) docs = docs.slice(skip);
      if (limit) docs = docs.slice(0, limit);
      if (fields) {
        docs = docs.map((d) => Object.fromEntries([['_id', d._id], ...fields.map((f) => [f, d[f]])]));
      }
      return clone(docs);
    },

    async findOne(coll, filter) {
      const hit = table(coll).find(matcher(filter));
      return hit ? clone(hit) : null;
    },

    async count(coll, filter) {
      return table(coll).filter(matcher(filter)).length;
    },

    async insert(coll, doc) {
      const stored = { _id: newId(), ...clone(doc) };
      if (!stored.createdAt) stored.createdAt = new Date().toISOString();
      table(coll).push(stored);
      save();
      return clone(stored);
    },

    // Supports the two update operators the shop needs: $set and $inc.
    async update(coll, filter, update) {
      const hit = table(coll).find(matcher(filter));
      if (!hit) return 0;
      for (const [k, v] of Object.entries(update.$set ?? {})) hit[k] = clone(v);
      for (const [k, v] of Object.entries(update.$inc ?? {})) hit[k] = (hit[k] ?? 0) + v;
      save();
      return 1;
    },

    async bulkUpsert(coll, key, docs, { keepOnUpdate = [] } = {}) {
      const rows = table(coll);
      for (const doc of docs) {
        const existing = rows.find((r) => r[key] === doc[key]);
        if (existing) {
          const kept = Object.fromEntries(keepOnUpdate.filter((f) => f in existing).map((f) => [f, existing[f]]));
          Object.assign(existing, clone(doc), kept);
        } else {
          rows.push({ _id: newId(), ...clone(doc) });
        }
      }
      save();
    },

    // Removes rows whose key is not in `keep` (used to drop products that left the catalogue).
    async prune(coll, key, keep) {
      const rows = table(coll);
      const wanted = new Set(keep);
      const left = rows.filter((r) => wanted.has(r[key]));
      const removed = rows.length - left.length;
      if (removed) {
        rows.splice(0, rows.length, ...left);
        save();
      }
      return removed;
    },

    async close() {
      if (timer) flush();
    },
  };
}
