// server/routes/intelligence.js
'use strict';
const router = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const priceIntelService = require('../services/priceIntelService');

// GET /api/v1/intelligence/competitor-report
router.get('/competitor-report', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const report = await priceIntelService.getCompetitorReport();
    res.json(report);
  } catch (err) { next(err); }
});

// POST /api/v1/intelligence/run-now (manual trigger)
router.post('/run-now', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    priceIntelService.runWeeklyIntelligence().catch(() => {});
    res.json({ started: true });
  } catch (err) { next(err); }
});

module.exports = router;
