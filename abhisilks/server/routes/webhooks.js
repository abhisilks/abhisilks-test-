// server/routes/webhooks.js
// Outbound webhook registration (owner only).
'use strict';

const router  = require('express').Router();
const Webhook = require('../models/Webhook');
const crypto  = require('crypto');
const { authMiddleware, requireOwner } = require('../middleware/auth');

router.use(authMiddleware, requireOwner);

const VALID_EVENTS = [
  'order.created', 'order.delivered', 'payment.received',
  'return.requested', 'product.low_stock',
];

// POST /api/v1/webhooks
router.post('/', async (req, res, next) => {
  try {
    const { url, events, description } = req.body;
    if (!url)                         return res.status(400).json({ message: 'url required' });
    if (!events?.length)              return res.status(400).json({ message: 'events required' });
    const invalid = events.filter(e => !VALID_EVENTS.includes(e));
    if (invalid.length)               return res.status(400).json({ message: `Invalid events: ${invalid.join(', ')}` });

    const secret  = crypto.randomBytes(32).toString('hex');
    const webhook = await Webhook.create({ url, events, description, secret, isActive: true, createdBy: req.user._id });
    res.status(201).json({ ...webhook.toObject(), secret });
  } catch (err) { next(err); }
});

// GET /api/v1/webhooks
router.get('/', async (req, res, next) => {
  try {
    const webhooks = await Webhook.find({ createdBy: req.user._id })
      .select('-secret').lean();
    res.json(webhooks);
  } catch (err) { next(err); }
});

// DELETE /api/v1/webhooks/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await Webhook.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) { next(err); }
});

module.exports = router;
