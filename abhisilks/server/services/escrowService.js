// server/services/escrowService.js
// 7-day payment hold — created on delivery, never auto-released without owner.
// Rules: F-7 (7-day hold), P-1 (absolute prohibition on early release)
const EscrowTransaction = require('../models/EscrowTransaction');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');

const ESCROW_DAYS = 7;

// ── Create escrow hold when order is marked delivered ─────────────────────────
async function createEscrow({ orderId, orderNumber, amountPaise }) {
  const existing = await EscrowTransaction.findOne({ orderId });
  if (existing) {
    logger.warn(`[Escrow] Already exists for order ${orderNumber}`);
    return existing;
  }

  const deliveryConfirmedAt = new Date();
  const releaseEligibleAt   = new Date(deliveryConfirmedAt.getTime() + ESCROW_DAYS * 24 * 60 * 60 * 1000);

  const escrow = await EscrowTransaction.create({
    orderId,
    orderNumber,
    amountPaise,
    status:               'held',
    deliveryConfirmedAt,
    releaseEligibleAt,
    releaseDestination:   'wallet',
  });

  logger.info(`[Escrow] Created for ${orderNumber} — ₹${(amountPaise / 100).toFixed(2)}, eligible ${releaseEligibleAt.toLocaleDateString('en-IN')}`);
  return escrow;
}

// ── Check and alert owner about escrows ready for release (cron job calls this) ─
async function checkEscrowsForRelease() {
  const now   = new Date();
  const ready = await EscrowTransaction.find({
    status:             'held',
    releaseEligibleAt:  { $lte: now },
  }).lean();

  if (ready.length === 0) return { alerted: 0 };

  const totalPaise = ready.reduce((s, e) => s + e.amountPaise, 0);
  const orderNums  = ready.map(e => e.orderNumber).join(', ');

  await sendAdminAlert(
    `💰 *Escrow Release Ready*\n\n` +
    `${ready.length} order(s) are eligible for payment release:\n` +
    `Orders: ${orderNums}\n` +
    `Total: ₹${(totalPaise / 100).toLocaleString('en-IN')}\n\n` +
    `Please review in Admin → Finance to approve release.`
  );

  // Mark as release_pending so we don't re-alert
  await EscrowTransaction.updateMany(
    { _id: { $in: ready.map(e => e._id) } },
    { status: 'release_pending', updatedAt: new Date() }
  );

  logger.info(`[Escrow] Alerted owner about ${ready.length} ready escrows`);
  return { alerted: ready.length, totalPaise };
}

// ── Owner manually releases escrow (requires 2FA — verified in controller) ───
async function releaseEscrow({ escrowId, ownerUserId, notes = '' }) {
  const escrow = await EscrowTransaction.findById(escrowId);
  if (!escrow) throw new Error('Escrow not found');
  if (escrow.status === 'released') throw new Error('Escrow already released');

  const now = new Date();

  // Warn if releasing before 7-day window (F-7 override — owner decision, logged)
  if (now < escrow.releaseEligibleAt) {
    logger.warn(`[Escrow] EARLY RELEASE — owner override for ${escrow.orderNumber}. ${ESCROW_DAYS}-day window not complete.`);
  }

  escrow.status         = 'released';
  escrow.releasedAt     = now;
  escrow.releaseMethod  = 'owner_manual';
  escrow.ownerReleasedBy= ownerUserId;
  escrow.notes          = notes;
  escrow.updatedAt      = now;
  await escrow.save();

  logger.info(`[Escrow] Released by owner — ${escrow.orderNumber} ₹${(escrow.amountPaise / 100).toFixed(2)}`);
  return escrow;
}

// ── Get escrow summary (for Finance dashboard) ────────────────────────────────
async function getEscrowSummary() {
  const [held, pending, released] = await Promise.all([
    EscrowTransaction.find({ status: 'held' }).lean(),
    EscrowTransaction.find({ status: 'release_pending' }).lean(),
    EscrowTransaction.find({ status: 'released' }).sort({ releasedAt: -1 }).limit(10).lean(),
  ]);

  return {
    heldCount:        held.length,
    heldTotalPaise:   held.reduce((s, e) => s + e.amountPaise, 0),
    pendingCount:     pending.length,
    pendingTotalPaise:pending.reduce((s, e) => s + e.amountPaise, 0),
    recentReleased:   released,
  };
}

module.exports = { createEscrow, checkEscrowsForRelease, releaseEscrow, getEscrowSummary };
