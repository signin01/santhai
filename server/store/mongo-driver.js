// Talks to MongoDB Atlas through Mongoose. Same small interface as the file driver.
import mongoose from 'mongoose';
import { models } from '../models/index.js';

export async function createMongoDriver(uri) {
  mongoose.set('strictQuery', true);
  // If the connection string does not name a database, use one called "santhai".
  const namesDatabase = /^mongodb(?:\+srv)?:\/\/[^/?]+\/[^/?]+/.test(uri);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 9000,
    appName: 'santhai',
    ...(namesDatabase ? {} : { dbName: 'santhai' }),
  });

  return {
    kind: 'atlas',

    async init() {
      await Promise.all(Object.values(models).map((m) => m.init()));
    },

    async find(coll, filter = {}, { sort, skip = 0, limit, fields } = {}) {
      let query = models[coll].find(filter);
      if (fields) query = query.select(fields.join(' '));
      if (sort) query = query.sort(sort);
      if (skip) query = query.skip(skip);
      if (limit) query = query.limit(limit);
      return query.lean();
    },

    async findOne(coll, filter) {
      return models[coll].findOne(filter).lean();
    },

    async count(coll, filter) {
      return models[coll].countDocuments(filter);
    },

    async insert(coll, doc) {
      const created = await models[coll].create(doc);
      return created.toObject();
    },

    async update(coll, filter, update) {
      const res = await models[coll].updateOne(filter, update);
      return res.modifiedCount;
    },

    // Adds new documents and refreshes existing ones, but leaves the fields in keepOnUpdate
    // (stock, ratings) alone so a restart never resets what has already happened in the shop.
    async bulkUpsert(coll, key, docs, { keepOnUpdate = [] } = {}) {
      const ops = docs.map((doc) => {
        const set = { ...doc };
        const onInsert = {};
        for (const field of keepOnUpdate) {
          onInsert[field] = set[field];
          delete set[field];
        }
        const update = { $set: set };
        if (keepOnUpdate.length) update.$setOnInsert = onInsert;
        return { updateOne: { filter: { [key]: doc[key] }, update, upsert: true } };
      });
      await models[coll].bulkWrite(ops);
    },

    // Removes documents whose key is not in `keep`. This only ever runs in the "santhai" database that
    // this app creates, so a database that holds someone else's data is never touched.
    async prune(coll, key, keep) {
      if (mongoose.connection.name !== 'santhai') return 0;
      const res = await models[coll].deleteMany({ [key]: { $nin: keep } });
      return res.deletedCount ?? 0;
    },

    async close() {
      await mongoose.disconnect();
    },
  };
}
