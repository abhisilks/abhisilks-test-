// server/models/EscrowTransaction.js
// 7-day payment hold per order after delivery confirmation.
// Rules: F-7 (no release before 7 days), P-1 (absolute prohibition on early release)
// Only Owner with 2FA can manually release early — enforced in controller, not here.
const mongoose = require('mongoose');

const escrowTransactionSchema = new mongoose.Schema({
  orderId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  orderNumber:  { type: String, required: true },

  // Amount held in paise
  amountPaise:  { type: Number, required: true, min: 1 },

  status: {
    type: String,
    enum: ['held', 'release_pending', 'released', 'disputed'],
    default: 'held',
  },

  // Timeline
  deliveryConfirmedAt: { type: Date, required: true },  // when order marked delivered
  releaseEligibleAt:   { type: Date, required: true },  // deliveryConfirmedAt + 7 days
  releasedAt:          { type: Date },                  // when actually released

  // How was it released?
  releaseMethod: {
    type: String,
    enum: ['auto_cron', 'owner_manual', 'dispute_resolved'],
  },

  // Owner manual release requires 2FA confirmation token
  ownerReleaseToken:   { type: String, default: '' },   // one-time token, cleared after use
  ownerReleasedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Where funds go on release
  releaseDestination: {
    type: String,
    enum: ['wallet', 'owner_payout', 'refund'],
    default: 'wallet',
  },

  notes:        { type: String, default: '' },
  createdAt:    { type: Date, default: Date.now },
  updatedAt:    { type: Date, default: Date.now },
});

escrowTransactionSchema.index({ status: 1 });
escrowTransactionSchema.index({ releaseEligibleAt: 1 });
escrowTransactionSchema.index({ orderId: 1 });

module.exports = mongoose.model('EscrowTransaction', escrowTransactionSchema);
