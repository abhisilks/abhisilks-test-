// server/services/financialReporterService.js
// Every Sunday 8AM — builds P&L report, sends to owner private app ONLY.
// Rules: F-11 (private app only), S-3 (financial data never to any public channel), P-8
const WalletLedger   = require('../models/WalletLedger');
const EscrowTransaction = require('../models/EscrowTransaction');
const TurnoverTracker = require('../models/TurnoverTracker');
const CreditBalance  = require('../models/CreditBalance');
const Order          = require('../models/Order');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');

// NOTE: WhatsApp is used only as a CHANNEL POINTER here.
// The actual financial report goes to the private app (OWNER_APP_WEBHOOK).
// WhatsApp gets only: "Your weekly report is ready. Check the app."
const OWNER_APP_WEBHOOK = process.env.OWNER_APP_WEBHOOK || '';

// ── Generate weekly financial report ──────────────────────────────────────────
async function generateWeeklyReport() {
  logger.info('[FinancialReporter] Generating weekly report…');

  const now      = new Date();
  const weekAgo  = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    weekLedger,
    walletBalance,
    escrowSummary,
    turnover,
    weekOrders,
    creditBalances,
  ] = await Promise.all([
    WalletLedger.find({ createdAt: { $gte: weekAgo } }).lean(),
    WalletLedger.findOne().sort({ createdAt: -1 }).lean(),
    EscrowTransaction.find({ status: { $in: ['held', 'release_pending'] } }).lean(),
    TurnoverTracker.findOne({ singleton: 'main' }).lean(),
    Order.find({ createdAt: { $gte: weekAgo }, paymentStatus: 'paid' }).lean(),
    CreditBalance.find().lean(),
  ]);

  const weekRevenuePaise = weekOrders.reduce((s, o) => s + (o.totalAmount * 100), 0);
  const weekOrdersCount  = weekOrders.length;
  const currentBalancePaise = walletBalance?.balancePaise || 0;
  const escrowHeldPaise  = escrowSummary.reduce((s, e) => s + e.amountPaise, 0);

  const weekDebits  = weekLedger.filter(e => e.type === 'debit').reduce((s, e) => s + e.amountPaise, 0);
  const weekCredits = weekLedger.filter(e => e.type === 'credit').reduce((s, e) => s + e.amountPaise, 0);

  const report = {
    generatedAt:      now,
    period:           'weekly',
    weekStart:        weekAgo,
    weekEnd:          now,
    orders: {
      count:          weekOrdersCount,
      revenuePaise:   weekRevenuePaise,
    },
    wallet: {
      currentBalancePaise,
      weekCreditsPaise: weekCredits,
      weekDebitsPaise:  weekDebits,
    },
    escrow: {
      heldCount:      escrowSummary.length,
      heldTotalPaise: escrowHeldPaise,
    },
    turnover: {
      totalRevenuePaise:  turnover?.totalRevenuePaise || 0,
      codEligible:        turnover?.codEligible || false,
      codEnabled:         turnover?.codEnabled  || false,
    },
    credits: creditBalances.map(c => ({
      service: c.service,
      status:  c.status,
      balance: c.balance,
      unit:    c.unit,
    })),
  };

  // Send report to owner private app (F-11)
  await sendToOwnerApp(report);

  // WhatsApp ping — summary ONLY, NO financial figures (S-3, P-8)
  await sendAdminAlert(
    `📊 *Weekly Report Ready*\n\n` +
    `Your AbhiSilks weekly financial summary is ready.\n` +
    `Please check the AbhiSilks admin app for the full report.\n\n` +
    `_Financial details are not shared over WhatsApp for security._`
  );

  logger.info('[FinancialReporter] Weekly report generated and delivered');
  return report;
}

// ── Send report to owner private app webhook ───────────────────────────────────
async function sendToOwnerApp(report) {
  if (!OWNER_APP_WEBHOOK) {
    logger.warn('[FinancialReporter] OWNER_APP_WEBHOOK not configured — logging report locally only');
    logger.info(`[FinancialReporter] Report: ${JSON.stringify({ ...report, _note: 'Configure OWNER_APP_WEBHOOK in .env' })}`);
    return;
  }

  try {
    const res = await fetch(OWNER_APP_WEBHOOK, {
      method:  'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-abhisilks-report-secret': process.env.ABHISILKS_ALERT_SECRET || '',
      },
      body: JSON.stringify({ type: 'weekly_financial_report', report }),
    });
    if (!res.ok) throw new Error(`Webhook HTTP ${res.status}`);
    logger.info('[FinancialReporter] Report delivered to owner app');
  } catch (err) {
    logger.error(`[FinancialReporter] Failed to deliver report: ${err.message}`);
  }
}

// ── Check and celebrate turnover milestones (B-7) ─────────────────────────────
async function checkMilestones(newRevenuePaise) {
  const tracker = await TurnoverTracker.findOne({ singleton: 'main' });
  if (!tracker) return;

  const celebrated = new Set(tracker.celebratedMilestonesPaise || []);

  for (const milestone of tracker.milestonesPaise) {
    if (tracker.totalRevenuePaise >= milestone && !celebrated.has(milestone)) {
      celebrated.add(milestone);
      const amtStr = milestone >= 10_000_000_00 ? `₹${milestone / 10_000_000_00}Cr` :
                     milestone >= 100_000_00     ? `₹${milestone / 100_000_00}L`    :
                                                   `₹${milestone / 100}`;

      // Mark COD eligible at ₹30L (B-6)
      const updates = { celebratedMilestonesPaise: [...celebrated], lastUpdatedAt: new Date() };
      if (milestone === 3_000_000_00 && !tracker.codEligible) {
        updates.codEligible    = true;
        updates.codEligibleAt  = new Date();
      }

      await TurnoverTracker.findOneAndUpdate({ singleton: 'main' }, updates);

      await sendAdminAlert(
        `🎉 *Milestone Reached!*\n\n` +
        `AbhiSilks has crossed *${amtStr}* in cumulative sales!\n\n` +
        `${milestone === 3_000_000_00 ? '🎊 COD unlock threshold reached! You can now enable COD from Admin → Settings.' : ''}\n\n` +
        `Well done! 🌸`
      );

      logger.info(`[FinancialReporter] Milestone celebrated: ${amtStr}`);
    }
  }
}

module.exports = { generateWeeklyReport, checkMilestones };
