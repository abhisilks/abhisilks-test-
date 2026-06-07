// server/models/Wishlist.js — Section B4
const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  items:  [{
    productId:         { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    addedAt:           { type: Date, default: Date.now },
    notifyOnRestock:   { type: Boolean, default: true },
    notifyOnSale:      { type: Boolean, default: true },
  }],
  updatedAt: { type: Date, default: Date.now },
});

wishlistSchema.index({ userId: 1 });
wishlistSchema.index({ 'items.productId': 1 });
module.exports = mongoose.model('Wishlist', wishlistSchema);
