// server/routes/outfit.js
'use strict';
const router = require('express').Router();
const outfitService = require('../services/outfitService');
const { cache } = require('../middleware/cache');

// GET /api/v1/products/:id/outfit-suggestions
router.get('/products/:id/outfit-suggestions', cache(86400), async (req, res, next) => {
  try {
    const suggestions = await outfitService.generateSuggestions(req.params.id);
    res.json({ suggestions });
  } catch (err) { next(err); }
});

module.exports = router;
