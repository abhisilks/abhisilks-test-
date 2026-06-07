// server/models/Review.js — Section B3
// Must have purchased the product (orderId required).
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  productId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User',    required: true },
  orderId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Order',   required: true },
  rating:       { type: Number, required: true, min: 1, max: 5 },
  title:        { type: String, default: '' },
  body:         { type: String, default: '' },
  images:       [{ type: String }],
  verified:     { type: Boolean, default: true },
  helpful:      { type: Number, default: 0 },
  reported:     { type: Boolean, default: false },
  aiSentiment:  { type: String, enum: ['positive', 'neutral', 'negative', ''], default: '' },
  aiSummary:    { type: String, default: '' },
  isApproved:   { type: Boolean, default: true },
  createdAt:    { type: Date, default: Date.now },
});

reviewSchema.index({ productId: 1, createdAt: -1 });
reviewSchema.index({ userId: 1 });
reviewSchema.index({ rating: 1 });
module.exports = mongoose.model('Review', reviewSchema);
