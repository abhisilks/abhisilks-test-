// server/routes/apikeys.js
// API key management (owner only).
'use strict';

const router = require('express').Router();
const ApiKey = require('../models/ApiKey');
const crypto = require('crypto');
const { authMiddleware, requireOwner } = require('../middleware/auth');

router.use(authMiddleware, requireOwner);

// POST /api/v1/api-keys
router.post('/', async (req, res, next) => {
  try {
    const { name, scopes = [], expiresAt } = req.body;
    if (!name) return res.status(400).json({ message: 'name required' });

    const key     = `as_${crypto.randomBytes(32).toString('hex')}`;
    const apiKey  = await ApiKey.create({
      name, scopes, key,
      createdBy: req.user._id,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive: true,
    });

    // Return key once — never shown again
    res.status(201).json({ ...apiKey.toObject(), key });
  } catch (err) { next(err); }
});

// GET /api/v1/api-keys (list without key values)
router.get('/', async (req, res, next) => {
  try {
    const keys = await ApiKey.find({ createdBy: req.user._id })
      .select('-key').lean();
    res.json(keys);
  } catch (err) { next(err); }
});

// DELETE /api/v1/api-keys/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await ApiKey.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ revoked: true });
  } catch (err) { next(err); }
});

module.exports = router;
