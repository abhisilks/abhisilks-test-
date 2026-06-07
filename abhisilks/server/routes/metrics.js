// server/routes/metrics.js
'use strict';
const router           = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const metricsService   = require('../services/metricsService');

// GET /api/v1/metrics
router.get('/', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const metrics = await metricsService.getMetrics();
    res.json(metrics || {
      totalRevenue: 0, totalCustomers: 0, totalTurnover: 0,
      monthlyRevenue: 0, monthlyCustomers: 0, monthlyTurnover: 0,
    });
  } catch (err) { next(err); }
});

// GET /api/v1/metrics/unlock-progress
router.get('/unlock-progress', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const progress = await metricsService.getUnlockProgress();
    res.json(progress);
  } catch (err) { next(err); }
});

module.exports = router;
