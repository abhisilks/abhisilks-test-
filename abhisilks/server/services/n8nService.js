// server/services/n8nService.js
// n8n social posting pipeline — triggers workflows via webhook.
// If n8n is offline, degrades gracefully (never throws).
// Rules: C-2 (all posts require owner approval before calling these functions),
//        A-2 (approvalController calls these only after approval is confirmed).
'use strict';

const MediaCampaign = require('../models/MediaCampaign');
const AgentApproval = require('../models/AgentApproval');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');

const N8N_URL            = process.env.N8N_URL            || 'http://localhost:5678';
const N8N_WEBHOOK_URL    = process.env.N8N_WEBHOOK_URL    || 'http://localhost:5678/webhook';
const N8N_WEBHOOK_SECRET = process.env.N8N_WEBHOOK_SECRET || '';
const TIMEOUT_MS         = 10_000;

// ── isAvailable() ─────────────────────────────────────────────────────────────
async function isAvailable() {
  try {
    const res = await fetch(`${N8N_URL}/healthz`, {
      signal: AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch { return false; }
}

// ── Core: trigger a named webhook workflow ────────────────────────────────────
async function triggerWorkflow(workflowName, payload) {
  const url = `${N8N_WEBHOOK_URL}/${workflowName}`;
  try {
    const headers = { 'Content-Type': 'application/json' };
    if (N8N_WEBHOOK_SECRET) headers['x-abhisilks-secret'] = N8N_WEBHOOK_SECRET;

    const res = await fetch(url, {
      method:  'POST',
      headers,
      body:    JSON.stringify(payload),
      signal:  AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      logger.warn(`[n8n] Workflow ${workflowName} returned HTTP ${res.status}: ${body.slice(0, 200)}`);
      return { success: false, error: `HTTP ${res.status}` };
    }

    const data = await res.json().catch(() => ({}));
    logger.info(`[n8n] Workflow ${workflowName} triggered OK`);
    return { success: true, data };

  } catch (err) {
    logger.warn(`[n8n] Workflow ${workflowName} unreachable: ${err.message}`);
    return { success: false, error: err.message };
  }
}

// ── Post to Instagram ─────────────────────────────────────────────────────────
async function postToInstagram(campaignId, videoUrl, caption, hashtags = []) {
  const n8nUp = await isAvailable();
  if (!n8nUp) {
    logger.warn('[n8n] n8n offline — Instagram post deferred');
    await _handlePostFailure(campaignId, 'n8n offline');
    return { success: false };
  }

  const result = await triggerWorkflow('post-to-instagram', {
    campaignId:  campaignId.toString(),
    videoUrl,
    caption:     caption + '\n\n' + hashtags.map(h => h.startsWith('#') ? h : `#${h}`).join(' '),
    hashtags,
    accessToken: process.env.INSTAGRAM_ACCESS_TOKEN || '',
  });

  await _updateCampaignStatus(campaignId, result.success ? 'posted' : 'post_failed', result);
  return result;
}

// ── Post to YouTube ───────────────────────────────────────────────────────────
async function postToYouTube(campaignId, videoUrl, title, description) {
  const n8nUp = await isAvailable();
  if (!n8nUp) {
    logger.warn('[n8n] n8n offline — YouTube post deferred');
    await _handlePostFailure(campaignId, 'n8n offline');
    return { success: false };
  }

  const result = await triggerWorkflow('post-to-youtube', {
    campaignId:  campaignId.toString(),
    videoUrl,
    title,
    description,
    apiKey: process.env.YOUTUBE_API_KEY || '',
  });

  await _updateCampaignStatus(campaignId, result.success ? 'posted' : 'post_failed', result);
  return result;
}

// ── Post to Facebook ──────────────────────────────────────────────────────────
async function postToFacebook(campaignId, videoUrl, caption) {
  const n8nUp = await isAvailable();
  if (!n8nUp) {
    logger.warn('[n8n] n8n offline — Facebook post deferred');
    await _handlePostFailure(campaignId, 'n8n offline');
    return { success: false };
  }

  const result = await triggerWorkflow('post-to-facebook', {
    campaignId:  campaignId.toString(),
    videoUrl,
    caption,
    accessToken: process.env.FACEBOOK_PAGE_ACCESS_TOKEN || '',
  });

  await _updateCampaignStatus(campaignId, result.success ? 'posted' : 'post_failed', result);
  return result;
}

// ── Scheduled triggers (called by cron in server.js) ─────────────────────────
async function triggerWeeklyReport() {
  const result = await triggerWorkflow('weekly-report', { triggeredAt: new Date().toISOString() });
  if (!result.success) {
    logger.warn('[n8n] Weekly report trigger failed — will retry next Sunday');
  }
  return result;
}

async function triggerInventoryCheck() {
  return triggerWorkflow('inventory-check', { triggeredAt: new Date().toISOString() });
}

async function triggerDelayMonitor() {
  return triggerWorkflow('delay-monitor', { triggeredAt: new Date().toISOString() });
}

// ── Internal helpers ──────────────────────────────────────────────────────────
async function _updateCampaignStatus(campaignId, status, result) {
  try {
    const update = { status, updatedAt: new Date() };
    if (status === 'posted') update.postedAt = new Date();
    if (status === 'post_failed') update.qcNotes = result?.error || 'Post failed';

    await MediaCampaign.findByIdAndUpdate(campaignId, update);

    if (status === 'post_failed') {
      // Create approval alert for owner
      await AgentApproval.create({
        type:        'custom',
        status:      'pending',
        title:       `Social post failed — campaign ${campaignId}`,
        description: `A media post failed to publish. Error: ${result?.error || 'unknown'}. Please retry from /owner/creative.`,
        payload:     { campaignId: campaignId.toString(), error: result?.error },
        campaignId,
        nextAlertAt: new Date(Date.now() + 3 * 60 * 60 * 1000),
        cancelAt:    new Date(Date.now() + 9 * 60 * 60 * 1000),
      });

      await sendAdminAlert(
        `❌ *Social Post Failed*\n\nCampaign: ${campaignId}\nError: ${result?.error || 'unknown'}\n\nPlease retry from /owner/creative.`
      );
    }
  } catch (err) {
    logger.error(`[n8n] _updateCampaignStatus error: ${err.message}`);
  }
}

async function _handlePostFailure(campaignId, reason) {
  await _updateCampaignStatus(campaignId, 'post_failed', { error: reason });
}

module.exports = {
  isAvailable,
  triggerWorkflow,
  postToInstagram,
  postToYouTube,
  postToFacebook,
  triggerWeeklyReport,
  triggerInventoryCheck,
  triggerDelayMonitor,
};
