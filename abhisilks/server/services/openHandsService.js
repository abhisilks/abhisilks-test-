// server/services/openHandsService.js
// GROUP 7 — OpenHands: implements approved feature specs as GitHub PRs.
// Owner MUST approve spec before calling implementSpec().
// Rules: A-2 (new agent skill / code change always requires owner approval)
'use strict';

const FeatureSpec = require('../models/FeatureSpec');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');

const OPENHANDS_URL = process.env.OPENHANDS_URL || 'http://localhost:3000';
const OPENHANDS_KEY = process.env.OPENHANDS_API_KEY || '';
const GITHUB_REPO   = process.env.GITHUB_REPO || '';
const TIMEOUT_MS    = 30_000;

function headers() {
  const h = { 'Content-Type': 'application/json' };
  if (OPENHANDS_KEY) h['Authorization'] = `Bearer ${OPENHANDS_KEY}`;
  return h;
}

// ── isAvailable() ─────────────────────────────────────────────────────────────
async function isAvailable() {
  try {
    const res = await fetch(`${OPENHANDS_URL}/health`, {
      headers: headers(),
      signal:  AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch { return false; }
}

// ── Implement an approved spec ────────────────────────────────────────────────
// Owner must have approved the spec (status === 'pending' → caller changes to 'in_progress')
async function implementSpec(specId) {
  const spec = await FeatureSpec.findById(specId);
  if (!spec)                      throw new Error('Spec not found');
  if (spec.status !== 'pending')  throw new Error(`Spec status is ${spec.status} — must be pending`);
  if (!GITHUB_REPO)               throw new Error('GITHUB_REPO env var not set');

  spec.status    = 'in_progress';
  spec.updatedAt = new Date();
  await spec.save();

  try {
    const res = await fetch(`${OPENHANDS_URL}/api/conversations`, {
      method:  'POST',
      headers: headers(),
      body:    JSON.stringify({
        task:       spec.spec,
        repository: GITHUB_REPO,
        metadata:   { specId: specId.toString(), source: spec.source },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new Error(`OpenHands HTTP ${res.status}: ${body.slice(0, 100)}`);
    }

    const data = await res.json().catch(() => ({}));
    spec.status    = 'in_progress';
    spec.updatedAt = new Date();
    await spec.save();

    logger.info(`[OpenHands] Conversation ${data.conversationId} started for spec ${specId}`);

    await sendAdminAlert(
      `🤖 *OpenHands Started*\n\nSpec: ${spec.spec.slice(0, 200)}…\n\nConversation: ${data.conversationId}\nYou will be alerted when the PR is ready.`
    ).catch(() => {});

    return { conversationId: data.conversationId, status: data.status };

  } catch (err) {
    spec.status    = 'pending';
    spec.updatedAt = new Date();
    await spec.save();
    logger.error(`[OpenHands] implementSpec error: ${err.message}`);
    throw err;
  }
}

// ── Handle PR ready webhook from OpenHands ────────────────────────────────────
async function handlePRReady(conversationId, prUrl) {
  const spec = await FeatureSpec.findOne({ status: 'in_progress' }).sort({ updatedAt: -1 });
  if (spec) {
    spec.githubIssueUrl = prUrl;
    spec.status         = 'implemented';
    spec.updatedAt      = new Date();
    await spec.save();
  }

  await sendAdminAlert(
    `✅ *PR Ready for Review*\n\nOpenHands has created a pull request:\n${prUrl}\n\nPlease review and merge when ready.`
  ).catch(() => {});

  logger.info(`[OpenHands] PR ready: ${prUrl}`);
}

module.exports = { isAvailable, implementSpec, handlePRReady };
