// server/services/agentLightningService.js
// GROUP 8 — Collect RL training signals from real interactions.
// Positive: customer thanked, issue resolved, purchased after chat.
// Negative: customer escalated, complained again, churned.
// Actual training runs in repos/agent-lightning/ — this just records signals.
// Rules: M-1 (signals logged permanently), S-4 (anonymised)
'use strict';

const AgentSignal = require('../models/AgentSignal');
const logger = require('../utils/logger');

// ── Record a training signal ──────────────────────────────────────────────────
async function recordSignal(agentId, conversationId, signalType, context = '') {
  try {
    await AgentSignal.create({
      agentId,
      conversationId,
      signalType,
      context:   context.slice(0, 500),
      timestamp: new Date(),
    });
    logger.debug(`[AgentLightning] Signal recorded: ${signalType} for ${agentId}`);
  } catch (err) {
    logger.error(`[AgentLightning] recordSignal error: ${err.message}`);
  }
}

// ── Record positive signal (auto-detected from conversation outcomes) ─────────
async function recordPositive(agentId, conversationId, context) {
  return recordSignal(agentId, conversationId, 'positive', context);
}

// ── Record negative signal ────────────────────────────────────────────────────
async function recordNegative(agentId, conversationId, context) {
  return recordSignal(agentId, conversationId, 'negative', context);
}

// ── Get signal summary (for owner/system dashboard) ───────────────────────────
async function getSignalSummary(agentId, days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const query = { timestamp: { $gte: since } };
  if (agentId) query.agentId = agentId;

  const [positives, negatives, total] = await Promise.all([
    AgentSignal.countDocuments({ ...query, signalType: 'positive' }),
    AgentSignal.countDocuments({ ...query, signalType: 'negative' }),
    AgentSignal.countDocuments(query),
  ]);

  return {
    agentId: agentId || 'all',
    days,
    total,
    positives,
    negatives,
    positiveRate: total > 0 ? Math.round((positives / total) * 100) : 0,
  };
}

module.exports = { recordSignal, recordPositive, recordNegative, getSignalSummary };
