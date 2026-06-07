// server/routes/automation.js
// These endpoints are called by n8n, LangGraph, and other automation tools.
// Protected by AUTOMATION_SECRET in .env — not user-facing.
const router  = require('express').Router();
const Order   = require('../models/Order');
const Return  = require('../models/Return');
const Notification = require('../models/Notification');
const MediaCampaign = require('../models/MediaCampaign');
const { sendShippingUpdate, sendDelayNotification, sendAdminAlert } = require('../services/whatsappService');
const logger  = require('../utils/logger');

// Middleware: verify automation secret
function automationAuth(req, res, next) {
  const secret = process.env.AUTOMATION_SECRET;
  if (!secret) return next(); // if not set, allow (dev mode)
  const provided = req.headers['x-automation-secret'] || req.query.secret;
  if (provided !== secret) return res.status(401).json({ message: 'Invalid automation secret' });
  next();
}

router.use(automationAuth);

// ── ORDER AUTOMATION ──────────────────────────────────────────────────────────

// POST /api/automation/orders/:id/notify-shipping
// n8n calls this when order is marked shipped
router.post('/orders/:id/notify-shipping', async (req, res) => {
  try {
    const { trackingNumber, courierName, language = 'en' } = req.body;
    const order = await Order.findById(req.params.id).lean();
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const result = await sendShippingUpdate(order, trackingNumber, courierName, language);

    await Notification.create({
      type:    'whatsapp',
      to:      order.customerInfo?.phone || '',
      channel: 'shipping_update',
      orderId: order._id,
      status:  result.sent ? 'sent' : 'failed',
      message: `Shipping update for #${order.orderNumber}`,
      externalId: result.messageId || '',
      language,
      sentAt:  result.sent ? new Date() : undefined,
    });

    return res.json({ sent: result.sent });
  } catch (err) {
    logger.error(`[Automation] notify-shipping error: ${err.message}`);
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/automation/orders/:id/notify-delay
router.post('/orders/:id/notify-delay', async (req, res) => {
  try {
    const { newEstimatedDate, reason, language = 'en' } = req.body;
    const order = await Order.findById(req.params.id).lean();
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const result = await sendDelayNotification(order, newEstimatedDate, reason, language);
    return res.json({ sent: result.sent });
  } catch (err) {
    logger.error(`[Automation] notify-delay error: ${err.message}`);
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/automation/orders/pending — n8n polls for unprocessed orders
router.get('/orders/pending', async (req, res) => {
  try {
    const since = req.query.since ? new Date(req.query.since) : new Date(Date.now() - 24 * 60 * 60 * 1000);
    const orders = await Order.find({
      status:    { $in: ['placed', 'confirmed'] },
      createdAt: { $gte: since },
    }).lean();
    return res.json(orders);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ── MEDIA AUTOMATION ─────────────────────────────────────────────────────────

// GET /api/automation/media/pending-approval
// Media pipeline calls this to get campaigns waiting for human review
router.get('/media/pending-approval', async (req, res) => {
  try {
    const campaigns = await MediaCampaign.find({ status: 'approval_pending' })
      .populate('productId', 'title category imageUrl')
      .populate('weaverId', 'name village')
      .lean();
    return res.json(campaigns);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/automation/media/:id/approve
router.post('/media/:id/approve', async (req, res) => {
  try {
    const campaign = await MediaCampaign.findByIdAndUpdate(
      req.params.id,
      { status: 'approved', approvedAt: new Date(), updatedAt: new Date() },
      { new: true }
    );
    if (!campaign) return res.status(404).json({ message: 'Campaign not found' });
    logger.info(`[Automation] Media campaign approved: ${campaign._id}`);
    return res.json(campaign);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/automation/media/:id/reject
router.post('/media/:id/reject', async (req, res) => {
  try {
    const { reason } = req.body;
    const campaign = await MediaCampaign.findByIdAndUpdate(
      req.params.id,
      { status: 'qc_failed', rejectedReason: reason || 'Rejected by admin', updatedAt: new Date() },
      { new: true }
    );
    return res.json(campaign);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/automation/media/:id/posted
// Called after social upload completes
router.post('/media/:id/posted', async (req, res) => {
  try {
    const { postUrl } = req.body;
    const campaign = await MediaCampaign.findByIdAndUpdate(
      req.params.id,
      { status: 'posted', postedAt: new Date(), postUrl: postUrl || '', updatedAt: new Date() },
      { new: true }
    );
    return res.json(campaign);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/automation/media/create — media pipeline creates a campaign
router.post('/media/create', async (req, res) => {
  try {
    const campaign = await MediaCampaign.create({ ...req.body, status: 'draft' });
    return res.status(201).json(campaign);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// ── SYSTEM HEALTH ─────────────────────────────────────────────────────────────

// GET /api/automation/health — n8n health check
router.get('/health', async (req, res) => {
  const mongoose = require('mongoose');
  return res.json({
    status:    'ok',
    db:        mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    timestamp: new Date(),
    version:   '1.0.0',
  });
});

// POST /api/automation/admin-alert
router.post('/admin-alert', async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ message: 'Message required' });
  const result = await sendAdminAlert(message);
  return res.json(result);
});

module.exports = router;
