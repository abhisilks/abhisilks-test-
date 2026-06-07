// server/routes/analytics.js — Section A8: self-hosted analytics
'use strict';
const router = require('express').Router();
const AnalyticsEvent = require('../models/AnalyticsEvent');
const { authMiddleware, requireOwner } = require('../middleware/auth');

// POST /api/analytics/event — log client-side event (any user)
router.post('/event', async (req, res) => {
  try {
    const { event, sessionId, platform = 'web', page = '', data = {} } = req.body;
    if (!event) return res.status(400).json({ message: 'event required' });
    await AnalyticsEvent.create({
      event,
      userId:    req.user?._id,
      sessionId: sessionId || '',
      platform,
      page,
      data,
      timestamp: new Date(),
    });
    res.json({ logged: true });
  } catch { res.json({ logged: false }); }
});

// GET /api/analytics/summary — owner only
router.get('/summary', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const { days = 7 } = req.query;
    const since = new Date(Date.now() - parseInt(days) * 24 * 60 * 60 * 1000);
    const events = await AnalyticsEvent.aggregate([
      { $match: { timestamp: { $gte: since } } },
      { $group: { _id: '$event', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 50 },
    ]);
    res.json({ days: parseInt(days), events });
  } catch (err) { next(err); }
});

module.exports = router;
