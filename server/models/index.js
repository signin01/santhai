// The four MongoDB collections used by the shop.
import mongoose from 'mongoose';

const { Schema } = mongoose;
const options = { versionKey: false };

const productSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    brand: String,
    department: { type: String, index: true },
    departmentName: String,
    category: { type: String, index: true },
    price: { type: Number, required: true, min: 0 },
    mrp: Number,
    discountPct: Number,
    rating: Number,
    ratingCount: Number,
    ratingDist: [Number],
    stock: { type: Number, default: 0, min: 0 },
    sold: { type: Number, default: 0 },
    popularity: Number,
    photo: String,
    photos: [String],
    highlights: [String],
    description: String,
    specs: [{ _id: false, k: String, v: String }],
    tags: [String],
    deal: Boolean,
    featured: Boolean,
    createdAt: Date,
  },
  options,
);
productSchema.index({ department: 1, category: 1, price: 1 });
productSchema.index({ popularity: -1 });

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  options,
);

const orderSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    items: [{ _id: false, slug: String, name: String, photo: String, price: Number, qty: Number }],
    address: {
      name: String,
      phone: String,
      line1: String,
      line2: String,
      city: String,
      state: String,
      pincode: String,
    },
    paymentMethod: String,
    // pending, paid, cod (pay on delivery), cancelled or expired. Orders made before payments existed have none.
    paymentStatus: String,
    payment: { provider: String, providerOrderId: String, paymentId: String, paidAt: Date },
    placedAt: Date,
    expiresAt: Date,
    subtotal: Number,
    delivery: Number,
    total: Number,
    status: { type: String, default: 'placed' },
    createdAt: { type: Date, default: Date.now },
  },
  options,
);

const reviewSchema = new Schema(
  {
    slug: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    userName: String,
    rating: { type: Number, min: 1, max: 5, required: true },
    title: String,
    body: String,
    createdAt: { type: Date, default: Date.now },
  },
  options,
);
reviewSchema.index({ slug: 1, userId: 1 }, { unique: true });

export const models = {
  products: mongoose.model('Product', productSchema),
  users: mongoose.model('User', userSchema),
  orders: mongoose.model('Order', orderSchema),
  reviews: mongoose.model('Review', reviewSchema),
};
