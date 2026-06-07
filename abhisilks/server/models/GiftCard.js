// server/models/GiftCard.js — Section B7
const mongoose = require('mongoose');

const giftCardSchema = new mongoose.Schema({
  code:        { type: String, required: true, unique: true, uppercase: true },
  amount:      { type: Number, required: true },
  purchasedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  usedBy:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  usedAt:      { type: Date },
  expiresAt:   { type: Date, required: true },
  isActive:    { type: Boolean, default: true },
  createdAt:   { type: Date, default: Date.now },
});

giftCardSchema.index({ code: 1 });
giftCardSchema.index({ isActive: 1 });
module.exports = mongoose.model('GiftCard', giftCardSchema);
