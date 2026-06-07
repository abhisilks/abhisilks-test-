// server/services/churnService.js
// Calls ruflo model for churn prediction — creates owner approval for retention campaign.
// Rules: A-2 (campaigns always need owner approval), C-2 (no auto-broadcasts)
const User  = require('../models/User');
const Order = require('../models/Order');
const AgentApproval = require('../models/AgentApproval');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');
const path = require('path');
const fs   = require('fs');
const { spawn } = require('child_process');

const REPOS_DIR   = process.env.REPOS_DIR || path.join(__dirname, '../../repos');
const RUFLO_PATH  = path.join(REPOS_DIR, 'ruflo');

// ── Identify at-risk customers ────────────────────────────────────────────────
async function identifyAtRiskCustomers() {
  const cutoffs = { d30: new Date(Date.now() - 30 * 86400000), d60: new Date(Date.now() - 60 * 86400000), d90: new Date(Date.now() - 90 * 86400000) };
  const pipeline = [
    { $match: { paymentStatus: 'paid' } },
    { $group: { _id: '$user', lastOrder: { $max: '$createdAt' }, orderCount: { $sum: 1 }, totalSpent: { $sum: '$totalAmount' } } },
    { $match: { lastOrder: { $lt: cutoffs.d30 } } },
    { $sort: { lastOrder: 1 } },
    { $limit: 100 },
  ];

  const atRisk = await Order.aggregate(pipeline);
  if (!atRisk.length) return { atRisk: 0 };

  const users = await User.find({ _id: { $in: atRisk.map(a => a._id) } }).select('name email phone').lean();
  const userMap = Object.fromEntries(users.map(u => [u._id.toString(), u]));

  const segments = atRisk.map(a => ({
    userId:       a._id,
    user:         userMap[a._id.toString()],
    lastOrderAt:  a.lastOrder,
    orderCount:   a.orderCount,
    totalSpent:   a.totalSpent,
    daysSince:    Math.floor((Date.now() - new Date(a.lastOrder)) / 86400000),
  }));

  // Run ruflo model if available (best-effort)
  const rufloScript = path.join(RUFLO_PATH, 'predict_churn.py');
  let churnScores = {};
  if (fs.existsSync(rufloScript)) {
    try {
      churnScores = await runRuflo(rufloScript, segments);
    } catch (err) {
      logger.warn(`[Churn] Ruflo unavailable: ${err.message}`);
    }
  }

  // Create approval request for retention campaign (A-2 — never auto-broadcast)
  const approval = await AgentApproval.create({
    type:        'churn_campaign',
    status:      'pending',
    title:       `Customer Retention Campaign — ${segments.length} at-risk customers`,
    description: `${segments.length} customers haven't ordered in 30+ days.\n\nTop at-risk:\n${segments.slice(0, 5).map(s => `• ${s.user?.name || 'Unknown'} — ${s.daysSince} days since last order, ₹${s.totalSpent?.toLocaleString('en-IN')} spent total`).join('\n')}\n\nApprove to send personalized retention messages.`,
    payload:     { segments: segments.map(s => ({ userId: s.userId, daysSince: s.daysSince, churnScore: churnScores[s.userId?.toString()] || 0 })) },
    nextAlertAt: new Date(Date.now() + 3 * 60 * 60 * 1000),
    cancelAt:    new Date(Date.now() + 9 * 60 * 60 * 1000),
  });

  await sendAdminAlert(`📉 *Churn Risk Alert*\n\n${segments.length} customers haven't ordered in 30+ days.\n\nApprove a retention campaign in Admin → Approvals.`);

  logger.info(`[Churn] Identified ${segments.length} at-risk customers`);
  return { atRisk: segments.length, approval };
}

async function runRuflo(script, segments) {
  return new Promise((resolve) => {
    const proc = spawn('python3', [script, '--json', JSON.stringify(segments.map(s => ({ id: s.userId?.toString(), daysSince: s.daysSince, orderCount: s.orderCount })))], { timeout: 30_000 });
    let out = '';
    proc.stdout.on('data', d => { out += d.toString(); });
    proc.on('close', () => { try { resolve(JSON.parse(out)); } catch { resolve({}); } });
    proc.on('error', () => resolve({}));
  });
}

module.exports = { identifyAtRiskCustomers };
