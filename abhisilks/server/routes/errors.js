// server/routes/errors.js — Section E7: client error reporting
'use strict';
const router   = require('express').Router();
const ErrorLog = require('../models/ErrorLog');

// POST /api/errors/report — client-side error ingestion (no auth required)
router.post('/report', async (req, res) => {
  try {
    const { error, stack = '', page = '', platform = 'web', appVersion = '' } = req.body;
    if (!error) return res.status(400).json({ message: 'error required' });
    await ErrorLog.create({
      error: String(error).slice(0, 500),
      stack: String(stack).slice(0, 2000),
      page,
      userId:     req.user?._id,
      platform,
      appVersion,
      timestamp:  new Date(),
    });
    res.json({ reported: true });
  } catch { res.json({ reported: false }); }
});

module.exports = router;
