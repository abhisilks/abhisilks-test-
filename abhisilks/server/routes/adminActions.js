// server/routes/adminActions.js
'use strict';
const router = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const Order   = require('../models/Order');
const Product = require('../models/Product');
const User    = require('../models/User');
const logger  = require('../utils/logger');

let requireParent;
try { ({ requireParent } = require('../middleware/auth')); } catch { requireParent = requireOwner; }

// POST /api/v1/admin/orders/:id/mark-packed
router.post('/orders/:id/mark-packed', authMiddleware, requireParent || requireOwner, async (req, res, next) => {
  try {
    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status: 'packed', packedAt: new Date(), packedBy: req.user._id },
      { new: true }
    );
    if (!order) return res.status(404).json({ message: 'Order not found' });
    logger.info(`[Admin] Order ${order._id} marked packed by ${req.user._id}`);
    res.json({ success: true, orderId: order._id });
  } catch (err) { next(err); }
});

// GET /api/v1/admin/orders/today-packing
router.get('/orders/today-packing', authMiddleware, requireParent || requireOwner, async (req, res, next) => {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const orders = await Order.find({
      status:    { $in: ['confirmed', 'processing'] },
      createdAt: { $gte: todayStart },
    }).select('orderNumber items totalAmount createdAt customerInfo deliveryPartner').lean();

    const result = orders.map(o => ({
      orderNumber:     o.orderNumber || String(o._id).slice(-6).toUpperCase(),
      product:         o.items?.[0]?.name || o.items?.[0]?.productTitle || '—',
      quantity:        o.items?.reduce((s, i) => s + (i.quantity || 1), 0) || 1,
      deliveryPartner: o.deliveryPartner || 'TBD',
      customerName:    o.customerInfo?.name || '—',
      totalAmount:     o.totalAmount,
    }));

    res.json({ orders: result, count: result.length });
  } catch (err) { next(err); }
});

// POST /api/v1/admin/products/bulk-update
router.post('/products/bulk-update', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const { productIds, updates = {} } = req.body;
    if (!Array.isArray(productIds) || !productIds.length) {
      return res.status(400).json({ message: 'productIds array required' });
    }
    const allowed = {};
    if (updates.isActive  !== undefined) allowed.isActive  = updates.isActive;
    if (updates.category  !== undefined) allowed.category  = updates.category;
    if (updates.isFeatured !== undefined) allowed.isFeatured = updates.isFeatured;

    const result = await Product.updateMany({ _id: { $in: productIds } }, { $set: allowed });
    res.json({ success: true, modified: result.modifiedCount });
  } catch (err) { next(err); }
});

// GET /api/v1/admin/dashboard/stats
router.get('/dashboard/stats', authMiddleware, async (req, res, next) => {
  try {
    const role = req.user?.role;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [todayOrders, packingNeeded] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: todayStart } }),
      Order.countDocuments({ status: { $in: ['confirmed', 'processing'] } }),
    ]);

    const monthStart = new Date();
    monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    const monthOrdersAgg = await Order.aggregate([
      { $match: { createdAt: { $gte: monthStart }, status: { $nin: ['cancelled'] } } },
      { $group: { _id: null, revenue: { $sum: '$totalAmount' } } },
    ]);
    const thisMonthRevenue = monthOrdersAgg[0]?.revenue || 0;

    const todayOrdersAgg = await Order.aggregate([
      { $match: { createdAt: { $gte: todayStart }, status: { $nin: ['cancelled'] } } },
      { $group: { _id: null, revenue: { $sum: '$totalAmount' } } },
    ]);
    const todayRevenue = todayOrdersAgg[0]?.revenue || 0;

    if (role === 'parent' || role === 'father' || role === 'mother') {
      return res.json({
        todayOrders,
        thisMonthRevenue: Math.round(thisMonthRevenue),
        packingNeeded,
      });
    }

    // Owner stats
    let pendingApprovals = 0;
    try {
      const AgentApproval = require('../models/AgentApproval');
      pendingApprovals = await AgentApproval.countDocuments({ status: 'pending' });
    } catch {}

    let lowStock = 0;
    try {
      lowStock = await Product.countDocuments({ stock: { $lt: 5 }, isActive: true });
    } catch {}

    res.json({
      todayOrders,
      todayRevenue:     Math.round(todayRevenue),
      thisMonthRevenue: Math.round(thisMonthRevenue),
      packingNeeded,
      pendingApprovals,
      lowStock,
    });
  } catch (err) { next(err); }
});

// POST /api/v1/admin/weavers/:id/generate-story
router.post('/weavers/:id/generate-story', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const weaverStoryService = require('../services/weaverStoryService');
    const Weaver = require('../models/Weaver');
    const weaver = await Weaver.findById(req.params.id).lean();
    if (!weaver) return res.status(404).json({ message: 'Weaver not found' });

    weaverStoryService.generateWeaverStoryReel({
      weaverId:  req.params.id,
      productId: req.body.productId || null,
    }).catch(err => logger.error(`[AdminActions] Weaver story error: ${err.message}`));

    res.json({ jobStarted: true });
  } catch (err) { next(err); }
});

module.exports = router;
