// server/models/Coupon.js
// Auto-generated delay coupons — max ₹500 auto, above ₹500 needs owner approval.
// Rules: B-2 (coupon policy), A-1 (auto-issuance pre-approved within limits)
const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
  code:         { type: String, required: true, unique: true, uppercase: true },
  type:         { type: String, enum: ['percentage', 'flat'], default: 'flat' },

  // Value
  valuePaise:   { type: Number, required: true },   // flat discount in paise
  percentage:   { type: Number, default: 0 },       // if type = 'percentage'
  maxDiscountPaise: { type: Number, default: 0 },   // cap for percentage type

  // Why was this coupon issued?
  reason: {
    type: String,
    enum: ['delivery_delay', 'customer_service_recovery', 'owner_manual'],
    required: true,
  },

  // Linked context
  orderId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvalId:   { type: mongoose.Schema.Types.ObjectId, ref: 'AgentApproval' }, // if above ₹500

  // Validity
  expiresAt:    { type: Date, required: true },
  isActive:     { type: Boolean, default: true },

  // Usage
  usedAt:       { type: Date },
  usedInOrder:  { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  isUsed:       { type: Boolean, default: false },

  // Who issued it?
  issuedBy:     { type: String, enum: ['automaton', 'owner'], default: 'automaton' },

  // Minimum order value for this coupon to apply
  minOrderPaise: { type: Number, default: 0 },

  createdAt:    { type: Date, default: Date.now },
});

couponSchema.index({ code: 1 });
couponSchema.index({ userId: 1 });
couponSchema.index({ orderId: 1 });
couponSchema.index({ isActive: 1, isUsed: 1 });
couponSchema.index({ expiresAt: 1 });

module.exports = mongoose.model('Coupon', couponSchema);
