// server/controllers/agentController.js
// Customer agent — receives message, loads memory, replies via WhatsApp/Instagram.
// Rules: C-1 (auto-reply pre-approved), C-5 (brand voice), B-3 (abuse escalation)
const agentService         = require('../services/agentService');
const agentMemoryService   = require('../services/agentMemoryService');
const agentLightningService = require('../services/agentLightningService');
const { sendTextMessage, sendAdminAlert } = require('../services/whatsappService');
const User  = require('../models/User');
const Order = require('../models/Order');
const logger = require('../utils/logger');

// ── Internal: process customer message and reply ──────────────────────────────
async function processCustomerMessage({ phone, name, message, channel = 'whatsapp' }) {
  try {
    // Look up user by phone
    const user = await User.findOne({ phone: { $regex: phone.replace(/^\+?91/, ''), $options: 'i' } }).lean();
    const customerId = user?._id || null;

    // Get last order for context
    let orderContext = null;
    if (customerId) {
      orderContext = await Order.findOne({ user: customerId })
        .sort({ createdAt: -1 })
        .select('orderNumber status totalAmount')
        .lean();
    }

    // Get AI reply
    const { reply, language, isAbuse, escalate } = await agentService.chat({
      customerId,
      customerPhone: phone,
      message,
      channel,
      orderContext,
    });

    // Save agent reply to memory
    await agentMemoryService.saveTurn({
      customerId,
      customerPhone: phone,
      channel,
      role:     'agent',
      message:  reply,
      language,
    });

    // Flag abusive conversations
    if (isAbuse) {
      const lastTurn = await agentMemoryService.loadContext({ customerPhone: phone, limit: 1 });
      if (lastTurn[0]) {
        await agentMemoryService.flagTurn({ memoryId: lastTurn[0]._id, flagReason: 'abuse_detected' });
      }
    }

    // Send reply (WhatsApp only for now — Instagram reply via API not in scope for MVP)
    if (channel === 'whatsapp' && !escalate) {
      await sendTextMessage(phone, reply);
    }

    // On escalation — pause AI, alert owner (B-3)
    if (escalate) {
      await sendTextMessage(phone, reply); // send the calm closing message
      await agentMemoryService.markHumanHandled({ customerPhone: phone });
      await sendAdminAlert(
        `🚨 *Escalation Required*\n\n` +
        `Customer: ${name || phone}\n` +
        `Channel: ${channel}\n` +
        `Last message: ${message.slice(0, 200)}\n\n` +
        `AI has paused. Please respond manually.`
      );
      // Lightning signal — negative (escalation = failure to resolve)
      try {
        await agentLightningService.recordSignal('customer-agent', phone || 'unknown', 'negative');
      } catch (e) { /* non-critical */ }
    } else {
      // Lightning signal — positive (resolved without escalation)
      try {
        await agentLightningService.recordSignal('customer-agent', phone || 'unknown', 'positive');
      } catch (e) { /* non-critical */ }
    }

    return { reply, language, escalate };
  } catch (err) {
    logger.error(`[Agent] processCustomerMessage error: ${err.message}`);
    throw err;
  }
}

// ── POST /api/agent/chat (web chat endpoint) ─────────────────────────────────
const chat = async (req, res, next) => {
  try {
    const { message, channel = 'web' } = req.body;
    if (!message) return res.status(400).json({ message: 'message required' });

    const phone = req.user?.phone || '';
    const name  = req.user?.name  || '';

    // Save customer turn
    await agentMemoryService.saveTurn({
      customerId:    req.user?._id,
      customerPhone: phone,
      channel,
      role:          'customer',
      message,
    });

    const result = await processCustomerMessage({
      phone, name, message, channel,
    });

    return res.json(result);
  } catch (err) { next(err); }
};

// ── POST /api/agent/voice ─────────────────────────────────────────────────────
const voice = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Audio file required' });
    const { processVoiceCall } = require('../services/voiceAgentService');
    const result = await processVoiceCall({
      audioFilePath: req.file.path,
      customerId:    req.user?._id,
      customerPhone: req.user?.phone || '',
    });
    return res.json(result);
  } catch (err) { next(err); }
};

// ── GET /api/agent/conversations/:customerId (admin only) ─────────────────────
const getConversations = async (req, res, next) => {
  try {
    const { limit = 50 } = req.query;
    const turns = await agentMemoryService.loadContext({
      customerId:    req.params.customerId,
      limit:         parseInt(limit),
    });
    return res.json(turns);
  } catch (err) { next(err); }
};

// ── GET /api/agent/all-conversations (admin — list customers) ─────────────────
const getAllConversations = async (req, res, next) => {
  try {
    const AgentMemory = require('../models/AgentMemory');
    const recent = await AgentMemory.aggregate([
      { $sort: { createdAt: -1 } },
      { $group: {
        _id:        '$customerPhone',
        lastMessage:{ $first: '$message' },
        lastAt:     { $first: '$createdAt' },
        channel:    { $first: '$channel' },
        flagged:    { $max: '$flagged' },
        turnCount:  { $sum: 1 },
        customerId: { $first: '$customerId' },
      }},
      { $sort: { lastAt: -1 } },
      { $limit: 100 },
    ]);
    return res.json(recent);
  } catch (err) { next(err); }
};

module.exports = { processCustomerMessage, chat, voice, getConversations, getAllConversations };
