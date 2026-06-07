// server/models/LoyaltyAccount.js
// Section B1 — Loyalty program. Disabled until ENABLE_LOYALTY=true.
const mongoose = require('mongoose');

const loyaltyAccountSchema = new mongoose.Schema({
  userId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  points:        { type: Number, default: 0, min: 0 },
  tier:          { type: String, enum: ['bronze', 'silver', 'gold', 'platinum'], default: 'bronze' },
  totalEarned:   { type: Number, default: 0 },
  totalRedeemed: { type: Number, default: 0 },
  tierUpdatedAt: { type: Date, default: Date.now },
  createdAt:     { type: Date, default: Date.now },
  updatedAt:     { type: Date, default: Date.now },
});

loyaltyAccountSchema.index({ userId: 1 });
loyaltyAccountSchema.index({ tier: 1 });
module.exports = mongoose.model('LoyaltyAccount', loyaltyAccountSchema);
