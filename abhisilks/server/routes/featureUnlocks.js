// server/routes/featureUnlocks.js
'use strict';
const router               = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const featureUnlockService = require('../services/featureUnlockService');

// GET /api/v1/features — all features grouped by team
router.get('/', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const teams = await featureUnlockService.getTeamStatus();
    res.json(teams);
  } catch (err) { next(err); }
});

// GET /api/v1/features/ready — features meeting requirements, not yet unlocked
router.get('/ready', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const ready = await featureUnlockService.getReadyToUnlock();
    res.json(ready);
  } catch (err) { next(err); }
});

// GET /api/v1/features/next — next 3 features closest to unlocking
router.get('/next', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const next3 = await featureUnlockService.getNextUnlocks(3);
    res.json(next3);
  } catch (err) { next(err); }
});

// POST /api/v1/features/:name/unlock
router.post('/:name/unlock', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const result = await featureUnlockService.unlockFeature(
      req.params.name,
      req.user?.email,
      req.body?.notes
    );
    if (!result.success) return res.status(400).json({ error: result.error });
    res.json(result);
  } catch (err) { next(err); }
});

// POST /api/v1/features/:name/lock
router.post('/:name/lock', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const result = await featureUnlockService.lockFeature(req.params.name, req.body?.reason);
    res.json(result);
  } catch (err) { next(err); }
});

module.exports = router;
