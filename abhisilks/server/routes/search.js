// server/routes/search.js — semantic product search + image search
'use strict';

const router  = require('express').Router();
const multer  = require('multer');
const Product = require('../models/Product');
const searchService = require('../services/searchService');
const logger  = require('../utils/logger');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

// GET /api/v1/search?q=query&lang=en
router.get('/', async (req, res, next) => {
  try {
    const { q = '', lang = 'en', limit = 20 } = req.query;
    if (!q.trim()) {
      const products = await Product.find({ isActive: true }).limit(Number(limit)).lean();
      return res.json({ products, total: products.length, query: q });
    }

    // Try semantic search first
    const semantic = await searchService.isAvailable()
      ? await searchService.semanticSearch(q, { lang, limit: Number(limit) }).catch(() => null)
      : null;

    if (semantic?.products?.length > 0) {
      return res.json({ products: semantic.products, total: semantic.total, query: q, source: 'semantic' });
    }

    // Fallback: MongoDB text search
    const products = await Product.find({
      isActive: true,
      $or: [
        { title:       { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { 'category.name': { $regex: q, $options: 'i' } },
        { tags:        { $in: [new RegExp(q, 'i')] } },
      ],
    }).limit(Number(limit)).lean();

    res.json({ products, total: products.length, query: q, source: 'text' });
  } catch (err) { next(err); }
});

// POST /api/v1/search/image — find similar products from uploaded image
router.post('/image', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'Image required' });

    let description = '';
    try {
      // Use MiniCPM-V via inferenceService to describe the image
      const inferenceService = require('../services/inferenceService');
      if (await inferenceService.isAvailable()) {
        const result = await inferenceService.describeImage(req.file.buffer, req.file.mimetype);
        description = result.description || '';
      }
    } catch { /* fallback to generic search */ }

    if (!description) description = 'silk saree traditional Indian';

    // Semantic search with AI description
    const semantic = await searchService.isAvailable()
      ? await searchService.semanticSearch(description, { limit: 20 }).catch(() => null)
      : null;

    if (semantic?.products?.length > 0) {
      return res.json({ products: semantic.products, total: semantic.total, description, source: 'vision+semantic' });
    }

    // MongoDB fallback
    const products = await Product.find({ isActive: true }).limit(20).lean();
    res.json({ products, total: products.length, description, source: 'fallback' });
  } catch (err) { next(err); }
});

module.exports = router;
