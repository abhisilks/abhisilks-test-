// server/routes/automaton.js
// Called exclusively by repos/automaton/ process.
// Protected by ABHISILKS_ALERT_SECRET header — not user-facing.
const router = require('express').Router();
const ctrl   = require('../controllers/automatonController');
const logger = require('../utils/logger');

// Middleware: verify automaton secret (same secret repos/automaton uses)
function automatonAuth(req, res, next) {
  const secret   = process.env.ABHISILKS_ALERT_SECRET;
  const provided = req.headers['x-abhisilks-alert-secret'];
  if (!secret) {
    logger.warn('[Automaton Route] ABHISILKS_ALERT_SECRET not set — allowing in dev mode');
    return next();
  }
  if (!provided || provided !== secret) {
    return res.status(401).json({ message: 'Invalid automaton secret' });
  }
  next();
}

router.use(automatonAuth);

// ── Wallet ────────────────────────────────────────────────────────────────────
router.get( '/wallet/balance',          ctrl.getWalletBalance);
router.post('/wallet/spend',            ctrl.spendWallet);
router.post('/wallet/fund',             ctrl.fundWallet);
router.post('/wallet/month-end-surplus',ctrl.monthEndSurplus);
router.post('/wallet/init-father-capital', ctrl.initFatherCapital);

// ── Escrow ────────────────────────────────────────────────────────────────────
router.get( '/escrow/summary',                       ctrl.getEscrowSummary);
router.post('/escrow/create',                        ctrl.createEscrow);
router.post('/escrow/:orderId/confirm-delivery',     ctrl.confirmDelivery);
router.post('/escrow/check-release',                 ctrl.checkEscrowRelease);

// ── Turnover ──────────────────────────────────────────────────────────────────
router.get( '/turnover',                 ctrl.getTurnover);
router.post('/turnover/update',          ctrl.updateTurnover);

// ── Inventory + reports (called by GitHub Actions cron) ──────────────────────
router.post('/inventory-check', async (req, res) => {
  try {
    const { runInventoryCheck } = require('../services/inventoryWatcherService');
    const result = await runInventoryCheck();
    return res.json(result);
  } catch (err) { return res.status(500).json({ error: err.message }); }
});

router.post('/weekly-report', async (req, res) => {
  try {
    const { generateWeeklyReport } = require('../services/financialReporterService');
    const report = await generateWeeklyReport();
    return res.json({ generated: true, ordersThisWeek: report.orders?.count });
  } catch (err) { return res.status(500).json({ error: err.message }); }
});

router.post('/credit-check', async (req, res) => {
  try {
    const { runCreditCheck } = require('../services/creditMonitorService');
    const result = await runCreditCheck();
    return res.json(result);
  } catch (err) { return res.status(500).json({ error: err.message }); }
});

router.post('/approval-timers', async (req, res, next) => {
  const { processApprovalTimers } = require('../controllers/approvalController');
  return processApprovalTimers(req, res, next);
});

// ── Owner Alert receiver (ABHISILKS_ALERT_URL points here) ───────────────────
// The automaton calls this endpoint for ALL alerts — never throws back an error
// so the automaton is never blocked by alert delivery failure.
router.post('/alert', async (req, res) => {
  try {
    const { severity, title, message, channel = 'owner', meta = {}, source, at } = req.body;
    const logger = require('../utils/logger');
    const { sendAdminAlert } = require('../services/whatsappService');
    const Notification = require('../models/Notification');

    // Log immediately and immutably (S-6 / M-1)
    logger.warn(`[Automaton Alert][${severity}][${channel}] ${title}: ${message}`);

    // Save to Notification log
    await Notification.create({
      type:    'whatsapp',
      to:      process.env.ADMIN_WHATSAPP_PHONE || 'owner',
      channel: `automaton_${channel}`,
      message: `[${severity.toUpperCase()}] ${title}: ${message}`,
      status:  'queued',
      sentAt:  at ? new Date(at) : new Date(),
    }).catch(() => {}); // non-blocking — log failure must not fail

    // Deliver to owner via WhatsApp (security + financial via same channel, F-11 / S-3)
    const emoji = severity === 'critical' ? '🚨' : severity === 'high' ? '⚠️' : '🔔';
    await sendAdminAlert(`${emoji} *${title}*\n\n${message}`);

    // Push notification: owner alerts + security alerts
    const pushService = require('../services/pushNotificationService');
    if (await pushService.isAvailable().catch(() => false)) {
      if (channel === 'owner' || channel === 'security') {
        await pushService.sendToOwner(title, message).catch(() => {});
      }
      if (meta.kind === 'milestone') {
        await pushService.sendToFamily(title, message).catch(() => {});
      }
      // WhatsApp for order packs (NOT push)
      if (meta.kind === 'order_pack') {
        // WhatsApp already sent above via sendAdminAlert — skip push
      }
    }

    return res.json({ received: true });
  } catch (err) {
    // Never return error — automaton must not crash on alert failure
    return res.json({ received: true, warning: 'Alert logged locally only' });
  }
});

// ── Health ────────────────────────────────────────────────────────────────────
router.get('/health', (req, res) => {
  const mongoose = require('mongoose');
  res.json({ status: 'ok', db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', timestamp: new Date() });
});

module.exports = router;
