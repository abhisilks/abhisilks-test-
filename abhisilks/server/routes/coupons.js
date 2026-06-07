// server/routes/coupons.js — coupon validate, apply, list, create (owner only)
'use strict';
const router         = require('express').Router();
const Coupon         = require('../models/Coupon');
const couponService  = require('../services/couponService');
const { authMiddleware, requireOwner } = require('../middleware/auth');
const logger         = require('../utils/logger');

// POST /api/v1/coupons/validate
router.post('/validate', authMiddleware, async (req, res, next) => {
  try {
    const { code, orderAmount } = req.body;
    if (!code || !orderAmount) return res.status(400).json({ message: 'code and orderAmount required' });

    const coupon = await Coupon.findOne({ code: code.toUpperCase().trim(), isActive: true, isUsed: false });
    if (!coupon) return res.json({ valid: false, message: 'Coupon not found or already used' });

    if (coupon.expiresAt < new Date()) return res.json({ valid: false, message: 'Coupon expired' });
    if (coupon.userId && coupon.userId.toString() !== req.user._id.toString()) {
      return res.json({ valid: false, message: 'Coupon not valid for your account' });
    }

    const orderPaise = Math.round(orderAmount * 100);
    if (coupon.minOrderPaise && orderPaise < coupon.minOrderPaise) {
      return res.json({
        valid: false,
        message: `Minimum order ₹${(coupon.minOrderPaise / 100)} required for this coupon`,
      });
    }

    let discountAmount = coupon.valuePaise / 100;
    if (coupon.type === 'percentage') {
      discountAmount = Math.min(
        (orderAmount * coupon.percentage) / 100,
        coupon.maxDiscountPaise ? coupon.maxDiscountPaise / 100 : Infinity
      );
    }

    return res.json({ valid: true, discountAmount, couponId: coupon._id });
  } catch (err) { next(err); }
});

// POST /api/v1/coupons/apply
router.post('/apply', authMiddleware, async (req, res, next) => {
  try {
    const { code, orderId } = req.body;
    if (!code || !orderId) return res.status(400).json({ message: 'code and orderId required' });

    const coupon = await Coupon.findOne({ code: code.toUpperCase().trim(), isActive: true, isUsed: false });
    if (!coupon) return res.status(404).json({ message: 'Coupon not found or already used' });

    coupon.isUsed = true;
    coupon.usedAt = new Date();
    coupon.usedInOrder = orderId;
    await coupon.save();

    logger.info(`[Coupon] Applied ${coupon.code} to order ${orderId}`);
    return res.json({ success: true, coupon: { code: coupon.code, valuePaise: coupon.valuePaise } });
  } catch (err) { next(err); }
});

// GET /api/v1/coupons/mine — unused coupons for current user
router.get('/mine', authMiddleware, async (req, res, next) => {
  try {
    const coupons = await Coupon.find({
      userId:   req.user._id,
      isUsed:   false,
      isActive: true,
      expiresAt: { $gt: new Date() },
    }).lean();
    return res.json({ coupons });
  } catch (err) { next(err); }
});

// POST /api/v1/coupons — owner creates coupon manually
router.post('/', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const { code, type, valuePaise, percentage, maxDiscountPaise, minOrderPaise, userId, reason, validDays = 30 } = req.body;
    if (!code || !reason) return res.status(400).json({ message: 'code and reason required' });

    const coupon = await Coupon.create({
      code:             code.toUpperCase().trim(),
      type:             type || 'flat',
      valuePaise:       valuePaise || 0,
      percentage:       percentage || 0,
      maxDiscountPaise: maxDiscountPaise || 0,
      minOrderPaise:    minOrderPaise || 0,
      reason,
      userId:           userId || null,
      expiresAt:        new Date(Date.now() + validDays * 24 * 60 * 60 * 1000),
      issuedBy:         'owner',
    });

    logger.info(`[Coupon] Owner created coupon ${coupon.code}`);
    return res.status(201).json({ coupon });
  } catch (err) { next(err); }
});

module.exports = router;
