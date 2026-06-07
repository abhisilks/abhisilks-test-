// server/routes/notifications.js — Section C (Push Notifications + In-App Notification Centre)
'use strict';
const router               = require('express').Router();
const DeviceToken          = require('../models/DeviceToken');
const CustomerNotification = require('../models/CustomerNotification');
const { authMiddleware }   = require('../middleware/auth');

// ── Device Token Registration ─────────────────────────────────────────────────
// POST /api/notifications/register-device
router.post('/register-device', authMiddleware, async (req, res, next) => {
  try {
    const { fcmToken, platform = 'android' } = req.body;
    if (!fcmToken) return res.status(400).json({ message: 'fcmToken required' });

    await DeviceToken.findOneAndUpdate(
      { fcmToken },
      {
        userId:   req.user._id,
        fcmToken,
        role:     req.user.adminRole || 'customer',
        platform,
        lastUsed: new Date(),
      },
      { upsert: true, new: true }
    );

    return res.json({ registered: true });
  } catch (err) { next(err); }
});

// ── In-App Notification Centre ────────────────────────────────────────────────

// GET /api/notifications — last 50, unread first
router.get('/', authMiddleware, async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.unread === 'true') filter.read = false;
    if (req.query.type) filter.type = req.query.type;

    const notifications = await CustomerNotification
      .find(filter)
      .sort({ read: 1, createdAt: -1 })
      .limit(50)
      .lean();

    return res.json({ notifications });
  } catch (err) { next(err); }
});

// GET /api/notifications/unread-count — badge count
router.get('/unread-count', authMiddleware, async (req, res, next) => {
  try {
    const count = await CustomerNotification.countDocuments({ userId: req.user._id, read: false });
    return res.json({ count });
  } catch (err) { next(err); }
});

// POST /api/notifications/:id/read
router.post('/:id/read', authMiddleware, async (req, res, next) => {
  try {
    const notif = await CustomerNotification.findOne({ _id: req.params.id, userId: req.user._id });
    if (!notif) return res.status(404).json({ message: 'Notification not found' });
    notif.read = true;
    notif.readAt = new Date();
    await notif.save();
    return res.json({ success: true });
  } catch (err) { next(err); }
});

// POST /api/notifications/read-all
router.post('/read-all', authMiddleware, async (req, res, next) => {
  try {
    await CustomerNotification.updateMany(
      { userId: req.user._id, read: false },
      { read: true, readAt: new Date() }
    );
    return res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
