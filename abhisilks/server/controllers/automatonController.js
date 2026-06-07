// server/controllers/automatonController.js
// Thin layer for /api/automaton/* — called by repos/automaton/ process only.
// Validates ABHISILKS_ALERT_SECRET header on every request.
// Rules: F-1 (₹500 cap), F-2 (₹1000 floor), F-7 (escrow), F-6 (profit split)
const walletService  = require('../services/walletService');
const escrowService  = require('../services/escrowService');
const { FatherCapitalSummary } = require('../models/FatherCapital');
const TurnoverTracker = require('../models/TurnoverTracker');
const WalletLedger   = require('../models/WalletLedger');
const { checkMilestones } = require('../services/financialReporterService');
const logger = require('../utils/logger');
const crypto = require('crypto');

// ── Wallet: GET /api/automaton/wallet/balance ─────────────────────────────────
const getWalletBalance = async (req, res, next) => {
  try {
    const balancePaise = await walletService.getBalance();
    return res.json({ balancePaise, balanceRupees: (balancePaise / 100).toFixed(2) });
  } catch (err) { next(err); }
};

// ── Wallet: POST /api/automaton/wallet/spend ──────────────────────────────────
const spendWallet = async (req, res, next) => {
  try {
    const { amountPaise, category, description, orderId, approvalId } = req.body;
    if (!amountPaise || !category || !description)
      return res.status(400).json({ message: 'amountPaise, category, description required' });

    const result = await walletService.spendWallet({ amountPaise, category, description, orderId, approvalId });
    return res.json(result);
  } catch (err) { next(err); }
};

// ── Wallet: POST /api/automaton/wallet/fund ───────────────────────────────────
const fundWallet = async (req, res, next) => {
  try {
    const { amountPaise, category, description, orderId } = req.body;
    if (!amountPaise || !category || !description)
      return res.status(400).json({ message: 'amountPaise, category, description required' });

    const result = await walletService.creditWallet({ amountPaise, category, description, orderId, triggeredBy: 'automaton' });
    return res.json(result);
  } catch (err) { next(err); }
};

// ── Wallet: POST /api/automaton/wallet/month-end-surplus ─────────────────────
const monthEndSurplus = async (req, res, next) => {
  try {
    const { infrastructureCostsPaise = 0 } = req.body;
    const result = await walletService.processMonthEndSurplus({ infrastructureCostsPaise });
    return res.json(result);
  } catch (err) { next(err); }
};

// ── Wallet: POST /api/automaton/wallet/init-father-capital ───────────────────
const initFatherCapital = async (req, res, next) => {
  try {
    // This just acknowledges the call — actual FatherCapital records created by admin
    const summary = await FatherCapitalSummary.findOne({ singleton: 'main' }).lean();
    return res.json({ initialised: !!summary, summary: summary || null });
  } catch (err) { next(err); }
};

// ── Escrow: POST /api/automaton/escrow/create ─────────────────────────────────
const createEscrow = async (req, res, next) => {
  try {
    const { orderId, orderNumber, amountPaise } = req.body;
    if (!orderId || !orderNumber || !amountPaise)
      return res.status(400).json({ message: 'orderId, orderNumber, amountPaise required' });

    const escrow = await escrowService.createEscrow({ orderId, orderNumber, amountPaise });
    return res.status(201).json(escrow);
  } catch (err) { next(err); }
};

// ── Escrow: POST /api/automaton/escrow/:orderId/confirm-delivery ──────────────
const confirmDelivery = async (req, res, next) => {
  try {
    const Order = require('../models/Order');
    const order = await Order.findById(req.params.orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Create escrow on delivery confirmation
    const amountPaise = Math.round(order.totalAmount * 100);
    const escrow = await escrowService.createEscrow({
      orderId:     order._id,
      orderNumber: order.orderNumber,
      amountPaise,
    });

    // Update order status
    order.status    = 'delivered';
    order.updatedAt = new Date();
    await order.save();

    logger.info(`[Automaton] Delivery confirmed + escrow created for ${order.orderNumber}`);
    return res.json({ order, escrow });
  } catch (err) { next(err); }
};

// ── Escrow: POST /api/automaton/escrow/check-release ─────────────────────────
const checkEscrowRelease = async (req, res, next) => {
  try {
    const result = await escrowService.checkEscrowsForRelease();
    return res.json(result);
  } catch (err) { next(err); }
};

// ── Escrow: GET /api/automaton/escrow/summary ─────────────────────────────────
const getEscrowSummary = async (req, res, next) => {
  try {
    const summary = await escrowService.getEscrowSummary();
    return res.json(summary);
  } catch (err) { next(err); }
};

// ── Turnover: GET /api/automaton/turnover ─────────────────────────────────────
const getTurnover = async (req, res, next) => {
  try {
    const tracker = await TurnoverTracker.findOne({ singleton: 'main' }).lean();
    return res.json(tracker || { totalRevenuePaise: 0, totalOrdersCount: 0, codEligible: false, codEnabled: false });
  } catch (err) { next(err); }
};

// ── Turnover: POST update after payment ──────────────────────────────────────
const updateTurnover = async (req, res, next) => {
  try {
    const { amountPaise, orderId } = req.body;
    if (!amountPaise) return res.status(400).json({ message: 'amountPaise required' });

    const tracker = await TurnoverTracker.findOneAndUpdate(
      { singleton: 'main' },
      { $inc: { totalRevenuePaise: amountPaise, totalOrdersCount: 1 }, lastOrderId: orderId, lastUpdatedAt: new Date() },
      { upsert: true, new: true }
    );

    // Check milestones (B-7, B-6)
    await checkMilestones(tracker.totalRevenuePaise);

    return res.json({ tracker });
  } catch (err) { next(err); }
};

module.exports = {
  getWalletBalance,
  spendWallet,
  fundWallet,
  monthEndSurplus,
  initFatherCapital,
  createEscrow,
  confirmDelivery,
  checkEscrowRelease,
  getEscrowSummary,
  getTurnover,
  updateTurnover,
};
