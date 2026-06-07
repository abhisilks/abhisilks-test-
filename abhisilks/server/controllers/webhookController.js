// server/controllers/webhookController.js
// Receives inbound WhatsApp + Instagram messages from Meta webhooks.
// Verifies Meta signature, routes to agentController.
const crypto = require('crypto');
const agentMemoryService = require('../services/agentMemoryService');
const { processMomConsentReply } = require('../services/talentApprovalService');
const { sendAdminAlert } = require('../services/whatsappService');
const logger = require('../utils/logger');

const META_APP_SECRET = process.env.META_APP_SECRET || '';

// ── Verify Meta webhook challenge (GET) ───────────────────────────────────────
const verifyWebhook = (req, res) => {
  const mode      = req.query['hub.mode'];
  const token     = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.META_VERIFY_TOKEN) {
    logger.info('[Webhook] Meta webhook verified');
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
};

// ── Verify Meta signature ─────────────────────────────────────────────────────
function verifyMetaSignature(req) {
  if (!META_APP_SECRET) return true; // skip verification if not configured
  const sig = req.headers['x-hub-signature-256'];
  if (!sig) return false;
  const expected = 'sha256=' + crypto
    .createHmac('sha256', META_APP_SECRET)
    .update(JSON.stringify(req.body))
    .digest('hex');
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

// ── Handle WhatsApp inbound message (POST) ────────────────────────────────────
const handleWhatsApp = async (req, res) => {
  // Always respond 200 immediately (Meta requires it within 20s)
  res.sendStatus(200);

  if (!verifyMetaSignature(req)) {
    logger.warn('[Webhook] Invalid Meta signature — dropping WhatsApp event');
    return;
  }

  try {
    const entries = req.body?.entry || [];
    for (const entry of entries) {
      for (const change of (entry.changes || [])) {
        const value    = change.value;
        const messages = value?.messages || [];
        for (const msg of messages) {
          await processWhatsAppMessage(msg, value);
        }
      }
    }
  } catch (err) {
    logger.error(`[Webhook] WhatsApp processing error: ${err.message}`);
  }
};

async function processWhatsAppMessage(msg, value) {
  const phone   = msg.from;
  const msgId   = msg.id;
  const type    = msg.type;
  const text    = msg.text?.body || msg.button?.text || '';
  const contact = (value.contacts || [])[0];
  const name    = contact?.profile?.name || 'Customer';

  // Dedup check
  const existing = await agentMemoryService.loadContext({ customerPhone: phone, limit: 1 });
  if (existing.some(t => t.externalMessageId === msgId)) {
    logger.debug(`[Webhook] Duplicate message ${msgId} — skipped`);
    return;
  }

  logger.info(`[Webhook] WhatsApp from ${phone}: "${text.slice(0, 80)}"`);

  // Check if this is mom's consent reply
  const momHandled = await processMomConsentReply(phone, text);
  if (momHandled !== null) return; // mom consent message — handled

  // Ignore non-text messages for now (images, audio handled separately)
  if (type !== 'text' && type !== 'button') {
    logger.debug(`[Webhook] Non-text message type "${type}" from ${phone} — logged but not processed`);
    await agentMemoryService.saveTurn({
      customerPhone:     phone,
      channel:           'whatsapp',
      role:              'customer',
      message:           `[${type} message]`,
      externalMessageId: msgId,
    });
    return;
  }

  // Save to memory
  await agentMemoryService.saveTurn({
    customerPhone:     phone,
    channel:           'whatsapp',
    role:              'customer',
    message:           text,
    externalMessageId: msgId,
  });

  // Route to agent (imported here to avoid circular deps)
  const { processCustomerMessage } = require('./agentController');
  await processCustomerMessage({ phone, name, message: text, channel: 'whatsapp' });
}

// ── Handle Instagram DM inbound (POST) ───────────────────────────────────────
const handleInstagram = async (req, res) => {
  res.sendStatus(200);

  if (!verifyMetaSignature(req)) {
    logger.warn('[Webhook] Invalid Meta signature — dropping Instagram event');
    return;
  }

  try {
    const entries = req.body?.entry || [];
    for (const entry of entries) {
      for (const message of (entry.messaging || [])) {
        if (!message.message?.text) continue;
        const senderId = message.sender?.id;
        const text     = message.message.text;
        const msgId    = message.message.mid;

        logger.info(`[Webhook] Instagram DM from ${senderId}: "${text.slice(0, 80)}"`);

        await agentMemoryService.saveTurn({
          customerPhone:     senderId, // using Instagram PSID as identifier
          channel:           'instagram',
          role:              'customer',
          message:           text,
          externalMessageId: msgId,
        });

        const { processCustomerMessage } = require('./agentController');
        await processCustomerMessage({ phone: senderId, message: text, channel: 'instagram' });
      }
    }
  } catch (err) {
    logger.error(`[Webhook] Instagram processing error: ${err.message}`);
  }
};

module.exports = { verifyWebhook, handleWhatsApp, handleInstagram };
