// server/routes/ownerAnalytics.js
'use strict';
const router = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const Order   = require('../models/Order');
const User    = require('../models/User');
const Product = require('../models/Product');
const logger  = require('../utils/logger');

function periodStart(period) {
  const now = new Date();
  if (period === 'year')  return new Date(now.getFullYear(), 0, 1);
  if (period === 'month') return new Date(now.getFullYear(), now.getMonth(), 1);
  // week default
  const d = new Date();
  d.setDate(d.getDate() - 7);
  return d;
}

// GET /api/v1/analytics/sales
router.get('/sales', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const { period = 'week' } = req.query;
    const since = periodStart(period);

    const orders = await Order.find({
      createdAt: { $gte: since },
      status:    { $nin: ['cancelled'] },
    }).lean();

    // Revenue by date
    const byDate = {};
    for (const o of orders) {
      const d = o.createdAt.toISOString().slice(0, 10);
      if (!byDate[d]) byDate[d] = { date: d, amount: 0, count: 0 };
      byDate[d].amount += o.totalAmount || 0;
      byDate[d].count  += 1;
    }
    const revenueArr = Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));

    const totalRevenue = orders.reduce((s, o) => s + (o.totalAmount || 0), 0);
    const avgOrderValue = orders.length ? totalRevenue / orders.length : 0;

    // Top products
    const productRevenue = {};
    for (const o of orders) {
      const items = o.items || o.products || [];
      for (const item of items) {
        const pid = String(item.product || item.productId || '');
        if (!pid) continue;
        if (!productRevenue[pid]) productRevenue[pid] = { productId: pid, revenue: 0, units: 0 };
        productRevenue[pid].revenue += (item.price || 0) * (item.quantity || 1);
        productRevenue[pid].units   += item.quantity || 1;
      }
    }
    const topProductIds = Object.entries(productRevenue)
      .sort((a, b) => b[1].revenue - a[1].revenue)
      .slice(0, 10)
      .map(e => e[0]);

    const topProductDocs = await Product.find({ _id: { $in: topProductIds } }).select('title name price').lean();
    const topProducts = topProductDocs.map(p => ({
      product: { id: p._id, name: p.title || p.name, price: p.price },
      revenue: productRevenue[String(p._id)]?.revenue || 0,
      units:   productRevenue[String(p._id)]?.units   || 0,
    }));

    res.json({
      period,
      revenue:        revenueArr,
      orders:         revenueArr.map(d => ({ date: d.date, count: d.count })),
      avgOrderValue:  Math.round(avgOrderValue),
      totalRevenue:   Math.round(totalRevenue),
      totalOrders:    orders.length,
      topProducts,
    });
  } catch (err) { next(err); }
});

// GET /api/v1/analytics/social
router.get('/social', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    let MediaCampaign;
    try { MediaCampaign = require('../models/MediaCampaign'); } catch { return res.json({ reelCount: 0, postedCount: 0, pendingApproval: 0, platformBreakdown: {} }); }

    const [total, posted, pending] = await Promise.all([
      MediaCampaign.countDocuments({}),
      MediaCampaign.countDocuments({ status: 'posted' }),
      MediaCampaign.countDocuments({ status: { $in: ['pending_approval', 'approved'] } }),
    ]);

    const platformAgg = await MediaCampaign.aggregate([
      { $group: { _id: '$platform', count: { $sum: 1 } } },
    ]);
    const platformBreakdown = {};
    for (const p of platformAgg) platformBreakdown[p._id] = p.count;

    res.json({ reelCount: total, postedCount: posted, pendingApproval: pending, platformBreakdown });
  } catch (err) { next(err); }
});

// GET /api/v1/analytics/customers
router.get('/customers', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [totalCustomers, newThisMonth] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'customer', createdAt: { $gte: monthStart } }),
    ]);

    // Repeat rate: customers with >1 order
    const repeatAgg = await Order.aggregate([
      { $group: { _id: '$userId', count: { $sum: 1 } } },
      { $group: { _id: null, total: { $sum: 1 }, repeats: { $sum: { $cond: [{ $gt: ['$count', 1] }, 1, 0] } } } },
    ]);
    const repeatData   = repeatAgg[0] || { total: 1, repeats: 0 };
    const repeatRate   = repeatData.total > 0 ? Math.round((repeatData.repeats / repeatData.total) * 100) : 0;
    const avgOrders    = repeatData.total > 0 ? (repeatData.total / (totalCustomers || 1)).toFixed(1) : 0;

    let churnRiskHigh = 0;
    try {
      const AgentSignal = require('../models/AgentSignal');
      churnRiskHigh = await AgentSignal.countDocuments({ type: 'churn_risk', level: 'high' });
    } catch { /* model may not exist */ }

    res.json({ totalCustomers, newThisMonth, repeatRate, avgOrdersPerCustomer: parseFloat(avgOrders), churnRiskHigh });
  } catch (err) { next(err); }
});

// GET /api/v1/analytics/competitor
router.get('/competitor', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const report = await require('../services/priceIntelService').getCompetitorReport();
    res.json(report);
  } catch (err) { next(err); }
});

// GET /api/v1/analytics/predictions
router.get('/predictions', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

    const recentOrders = await Order.find({ createdAt: { $gte: threeMonthsAgo } })
      .select('totalAmount createdAt status')
      .lean();

    const summary = {
      totalOrders:   recentOrders.length,
      totalRevenue:  recentOrders.reduce((s, o) => s + (o.totalAmount || 0), 0),
      avgPerDay:     (recentOrders.length / 90).toFixed(1),
    };

    // Try inference service
    try {
      const inferenceService = require('../services/inferenceService');
      const prompt = `Based on this 3-month data: ${JSON.stringify(summary)}, predict next week. Respond in JSON only: {"nextWeekOrders":N,"nextWeekRevenue":N,"festivalAlerts":[],"restockRecommendations":[]}`;
      const result = await inferenceService.generate(prompt);
      const parsed = JSON.parse(result.replace(/```json\n?|\n?```/g, '').trim());
      return res.json(parsed);
    } catch {
      // Fallback: simple projection
      return res.json({
        nextWeekOrders:         Math.round(parseFloat(summary.avgPerDay) * 7),
        nextWeekRevenue:        Math.round((summary.totalRevenue / 90) * 7),
        festivalAlerts:         [],
        restockRecommendations: [],
      });
    }
  } catch (err) { next(err); }
});

module.exports = router;
