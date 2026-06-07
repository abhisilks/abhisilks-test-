// server/services/couponService.js
// Generates delay coupons — max ₹500 auto, above needs owner approval (B-2).
const Coupon = require('../models/Coupon');
const AgentApproval = require('../models/AgentApproval');
const logger = require('../utils/logger');

const MAX_AUTO_COUPON_PAISE = 50_000; // ₹500 — B-2
const COUPON_EXPIRY_DAYS    = 30;

function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return 'AS' + Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

// ── Issue delay coupon (pre-approved up to ₹500) ─────────────────────────────
async function issueDelayCoupon({ orderId, userId, delayReason, valuePaise = 20_000 }) {
  // B-2: coupons above ₹500 need approval
  if (valuePaise > MAX_AUTO_COUPON_PAISE) {
    logger.warn(`[Coupon] ₹${(valuePaise / 100)} exceeds auto limit — creating approval request`);
    await AgentApproval.create({
      type:        'coupon_above_limit',
      status:      'pending',
      title:       `Delay Coupon Approval — ₹${(valuePaise / 100)}`,
      description: `A delay coupon of ₹${(valuePaise / 100)} was requested for order. Reason: ${delayReason}. This exceeds the ₹500 auto-limit — requires owner approval.`,
      payload:     { orderId, userId, valuePaise, delayReason },
      orderId,
      amountPaise: valuePaise,
      nextAlertAt: new Date(Date.now() + 3 * 60 * 60 * 1000),
      cancelAt:    new Date(Date.now() + 9 * 60 * 60 * 1000),
    });
    return { issued: false, reason: 'ABOVE_AUTO_LIMIT_PENDING_APPROVAL' };
  }

  const expiresAt = new Date(Date.now() + COUPON_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
  const code      = generateCode();

  const coupon = await Coupon.create({
    code,
    type:         'flat',
    valuePaise,
    reason:       'delivery_delay',
    orderId,
    userId,
    expiresAt,
    isActive:     true,
    issuedBy:     'automaton',
    minOrderPaise: 50_000, // ₹500 minimum order
  });

  logger.info(`[Coupon] Issued ${code} — ₹${(valuePaise / 100)} for order delay. Expires ${expiresAt.toLocaleDateString('en-IN')}`);
  return { issued: true, coupon };
}

// ── Validate coupon on checkout ───────────────────────────────────────────────
async function validateCoupon({ code, orderAmountPaise, userId }) {
  const coupon = await Coupon.findOne({ code: code.toUpperCase() });
  if (!coupon)                           return { valid: false, reason: 'COUPON_NOT_FOUND' };
  if (!coupon.isActive)                  return { valid: false, reason: 'COUPON_INACTIVE' };
  if (coupon.isUsed)                     return { valid: false, reason: 'ALREADY_USED' };
  if (new Date() > coupon.expiresAt)     return { valid: false, reason: 'EXPIRED' };
  if (coupon.userId && coupon.userId.toString() !== userId?.toString())
                                         return { valid: false, reason: 'NOT_FOR_THIS_USER' };
  if (coupon.minOrderPaise && orderAmountPaise < coupon.minOrderPaise)
                                         return { valid: false, reason: 'ORDER_TOO_SMALL', minPaise: coupon.minOrderPaise };

  const discountPaise = coupon.type === 'flat'
    ? coupon.valuePaise
    : Math.min(Math.floor(orderAmountPaise * coupon.percentage / 100), coupon.maxDiscountPaise || Infinity);

  return { valid: true, coupon, discountPaise };
}

// ── Mark coupon as used ───────────────────────────────────────────────────────
async function redeemCoupon({ code, orderId }) {
  const coupon = await Coupon.findOne({ code: code.toUpperCase() });
  if (!coupon || coupon.isUsed) return { success: false };
  coupon.isUsed    = true;
  coupon.usedAt    = new Date();
  coupon.usedInOrder = orderId;
  await coupon.save();
  return { success: true };
}

module.exports = { issueDelayCoupon, validateCoupon, redeemCoupon };
