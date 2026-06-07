// server/models/LoyaltyTransaction.js
// Section B1 — Every loyalty point earn/redeem/expire.
const mongoose = require('mongoose');

const loyaltyTransactionSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:      { type: String, enum: ['earn', 'redeem', 'expire', 'bonus'], required: true },
  points:    { type: Number, required: true },
  reason:    { type: String, default: '' },
  orderId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  expiresAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

loyaltyTransactionSchema.index({ userId: 1, createdAt: -1 });
loyaltyTransactionSchema.index({ orderId: 1 });
module.exports = mongoose.model('LoyaltyTransaction', loyaltyTransactionSchema);
