// server/routes/app.js — Section A7: app version + deep linking
'use strict';
const router = require('express').Router();

// GET /api/app/version — used by useAppUpdate hook
router.get('/version', (req, res) => {
  res.json({
    latestVersion:  process.env.APP_VERSION || '1.0.0',
    minRequired:    '1.0.0',
    updateUrl:      process.env.PLAY_STORE_URL || '',
    releaseNotes:   '',
    forceUpdate:    false,
  });
});

module.exports = router;
