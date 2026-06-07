// server/routes/family.js
// Parent panel endpoints — father and mother.
// F-9/P-4: owner's 30% NEVER appears in any response from this file.
'use strict';

const router = require('express').Router();
const { authMiddleware, requireOwner, requireParent, requireFamily } = require('../middleware/auth');
const Order        = require('../models/Order');
const WalletLedger = require('../models/WalletLedger');
const { FatherCapitalSummary } = require('../models/FatherCapital');
const TurnoverTracker = require('../models/TurnoverTracker');
const agentService = require('../services/agentService');
const logger = require('../utils/logger');

// ── GET /api/family/finance — parent view (NO owner 30%) ─────────────────────
router.get('/finance', authMiddleware, requireParent, async (req, res, next) => {
  try {
    const now      = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Revenue
    const [totalRevenueResult, monthRevenueResult] = await Promise.all([
      Order.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        { $match: { paymentStatus: 'paid', createdAt: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
    ]);

    const totalRevenue = totalRevenueResult[0]?.total || 0;
    const monthRevenue = monthRevenueResult[0]?.total || 0;

    // Father capital — returned so far
    const summary = await FatherCapitalSummary.findOne({ singleton: 'main' }).lean();

    // Business profit share: 70% of wallet credits (labelled as "Business operations fund")
    // Owner's 30% is NOT included — P-4, F-9
    const walletEntries = await WalletLedger.find({ category: 'profit_split' })
      .sort({ createdAt: -1 }).limit(1).lean();
    const walletBalance = walletEntries[0]?.balancePaise || 0;

    // This month returned to father
    const thisMonthReturned = await WalletLedger.aggregate([
      { $match: { category: { $in: ['father_return', 'month_end_surplus'] }, createdAt: { $gte: monthStart } } },
      { $group: { _id: null, total: { $sum: '$amountPaise' } } },
    ]);

    const turnover = await TurnoverTracker.findOne({ singleton: 'main' }).lean();

    return res.json({
      totalRevenue:          totalRevenue,
      thisMonthRevenue:      monthRevenue,
      totalReturned:         summary?.totalReturnedPaise ? summary.totalReturnedPaise / 100 : 0,
      remainingDebt:         summary?.remainingDebtPaise ? summary.remainingDebtPaise / 100 : 0,
      debtCleared:           summary?.debtCleared || false,
      thisMonthReturned:     (thisMonthReturned[0]?.total || 0) / 100,
      // 70% share — labelled neutrally for parents (never show 30% — F-9)
      businessProfitShare:   Math.round(walletBalance * 0.7) / 100,
      businessFundLabel:     'Business operations fund',
      turnoverTotal:         (turnover?.totalRevenuePaise || 0) / 100,
      codEligible:           turnover?.codEligible || false,
      // Note: totalInvested is CLASSIFIED (F-9) — not returned here
    });
  } catch (err) { next(err); }
});

// ── POST /api/family/chat — parent AI chatbot ─────────────────────────────────
router.post('/chat', authMiddleware, requireParent, async (req, res, next) => {
  try {
    const { message, currentPage = '', language = 'en' } = req.body;
    if (!message) return res.status(400).json({ message: 'message required' });

    const { reply } = await agentService.chat({
      customerId:    req.user._id,
      customerPhone: req.user.phone || '',
      message:       `[Parent panel - ${currentPage}] ${message}`,
      channel:       'internal',
    });

    return res.json({ response: reply, spokenText: reply });
  } catch (err) { next(err); }
});

// ── GET /api/family/finance/owner — owner full view (includes 30%) ────────────
router.get('/finance/owner', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const now        = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalRevenueResult, monthRevenueResult, lastEntry] = await Promise.all([
      Order.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        { $match: { paymentStatus: 'paid', createdAt: { $gte: monthStart } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]),
      WalletLedger.findOne().sort({ createdAt: -1 }).lean(),
    ]);

    const summary  = await FatherCapitalSummary.findOne({ singleton: 'main' }).lean();
    const turnover = await TurnoverTracker.findOne({ singleton: 'main' }).lean();

    const ownerPayouts = await WalletLedger.aggregate([
      { $match: { category: 'owner_payout' } },
      { $group: { _id: null, total: { $sum: '$amountPaise' } } },
    ]);

    return res.json({
      totalRevenue:      (totalRevenueResult[0]?.total || 0),
      thisMonthRevenue:  (monthRevenueResult[0]?.total || 0),
      walletBalance:     lastEntry?.balancePaise || 0,
      ownerPayoutTotal:  ownerPayouts[0]?.total || 0,  // owner's 30% cumulative
      fatherReturned:    summary?.totalReturnedPaise || 0,
      fatherDebt:        summary?.remainingDebtPaise || 0,
      debtCleared:       summary?.debtCleared || false,
      turnoverTotal:     turnover?.totalRevenuePaise || 0,
      codEligible:       turnover?.codEligible || false,
      codEnabled:        turnover?.codEnabled || false,
    });
  } catch (err) { next(err); }
});

// ── GET /api/family/revenue/monthly — last 12 months chart data ──────────────
router.get('/revenue/monthly', authMiddleware, requireParent, async (req, res, next) => {
  try {
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      months.push({ year: d.getFullYear(), month: d.getMonth() });
    }

    const results = await Promise.all(months.map(({ year, month }) => {
      const start = new Date(year, month, 1);
      const end   = new Date(year, month + 1, 1);
      return Order.aggregate([
        { $match: { paymentStatus: 'paid', createdAt: { $gte: start, $lt: end } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } },
      ]).then(r => ({
        label: new Date(year, month).toLocaleString('en-IN', { month: 'short', year: '2-digit' }),
        revenue: r[0]?.total || 0,
      }));
    }));

    res.json(results);
  } catch (err) { next(err); }
});

// ── GET /api/family/orders/stats ──────────────────────────────────────────────
router.get('/orders/stats', authMiddleware, requireParent, async (req, res, next) => {
  try {
    const now       = new Date();
    const todayStart  = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart   = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
    const monthStart  = new Date(now.getFullYear(), now.getMonth(), 1);

    const [today, thisWeek, thisMonth] = await Promise.all([
      Order.countDocuments({ createdAt: { $gte: todayStart } }),
      Order.countDocuments({ createdAt: { $gte: weekStart } }),
      Order.countDocuments({ createdAt: { $gte: monthStart } }),
    ]);

    res.json({ today, thisWeek, thisMonth });
  } catch (err) { next(err); }
});

module.exports = router;
