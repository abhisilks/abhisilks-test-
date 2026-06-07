// server/services/creditMonitorService.js
// Polls every 30min — alerts at 20%, freezes at 0%. Rules: F-4, F-5, IN-4, IN-5
const CreditBalance = require('../models/CreditBalance');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');

// ── Run credit check for all services ────────────────────────────────────────
async function runCreditCheck() {
  const services = await CreditBalance.find({ isActive: true }).lean();
  const alerts   = [];

  for (const svc of services) {
    const pct = svc.maxBalance > 0 ? (svc.balance / svc.maxBalance) * 100 : 100;

    // Oracle free tier — alert if ANY billing detected (IN-5)
    if (svc.service === 'oracle_free' && svc.balance < 0) {
      alerts.push(`🚨 ORACLE BILLING DETECTED — shut off + alert owner immediately`);
      await CreditBalance.findByIdAndUpdate(svc._id, { status: 'critical', updatedAt: new Date() });
      await sendAdminAlert(`🚨 *ORACLE BILLING ALERT*\n\nOracle is attempting to charge your account!\n\nService: ${svc.service}\n\nImmediate action required — check Oracle dashboard and disable any paid features NOW.`);
      continue;
    }

    if (svc.isFree) continue; // Free services — no credit tracking needed

    let newStatus = svc.status;

    if (svc.balance <= 0) {
      newStatus = 'exhausted';
      if (svc.status !== 'exhausted') {
        alerts.push(`❌ ${svc.service} EXHAUSTED`);
        await sendAdminAlert(`❌ *Credit Exhausted: ${svc.service}*\n\n${svc.service} has run out of credits.\n\nAll workloads on this service are frozen.\nPlease top up to resume. (Rule F-4)`);
      }
    } else if (pct <= svc.criticalThreshold) {
      newStatus = 'critical';
      if (svc.status !== 'critical' && svc.status !== 'exhausted') {
        alerts.push(`⚠️ ${svc.service} CRITICAL (${pct.toFixed(0)}%)`);
        await sendAdminAlert(`⚠️ *Critical: ${svc.service}*\n\nOnly ${pct.toFixed(0)}% credits remaining (${svc.balance} ${svc.unit}).\n\nPreparing for shutdown. (Rule IN-4)`);
      }
    } else if (pct <= svc.warnThreshold) {
      newStatus = 'warning';
      if (!['warning', 'critical', 'exhausted'].includes(svc.status)) {
        alerts.push(`🟡 ${svc.service} LOW (${pct.toFixed(0)}%)`);
        await sendAdminAlert(`🟡 *Low Credits: ${svc.service}*\n\n${pct.toFixed(0)}% credits remaining (${svc.balance} ${svc.unit}).\n\nPlease top up soon. (Rule IN-4)`);
      }
    } else {
      newStatus = 'healthy';
    }

    await CreditBalance.findByIdAndUpdate(svc._id, {
      status:       newStatus,
      lastCheckedAt: new Date(),
      updatedAt:    new Date(),
    });
  }

  logger.info(`[CreditMonitor] Check complete — ${services.length} services, ${alerts.length} alerts`);
  return { checked: services.length, alerts };
}

// ── Update a service balance (called after API balance fetch) ─────────────────
async function updateBalance({ service, balance, unit }) {
  return CreditBalance.findOneAndUpdate(
    { service },
    { balance, unit, lastCheckedAt: new Date(), updatedAt: new Date() },
    { upsert: true, new: true }
  );
}

module.exports = { runCreditCheck, updateBalance };
