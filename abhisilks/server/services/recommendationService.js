// server/services/recommendationService.js
// Section B — Personalised product recommendations using DeepSeek-R1.
'use strict';

const Product  = require('../models/Product');
const Order    = require('../models/Order');
const inferenceService = require('./inferenceService');
const logger   = require('../utils/logger');

// In-memory cache (keyed by userId, refreshed daily by cron)
const _cache = new Map();

async function getRecommendations(userId, limit = 8) {
  if (_cache.has(userId)) return _cache.get(userId);

  try {
    // Get user's order history
    const orders = await Order.find({ 'customerInfo.userId': userId })
      .sort({ createdAt: -1 }).limit(5).lean();
    const boughtCategories = [...new Set(
      orders.flatMap(o => o.items?.map(i => i.category) || [])
    )];

    // Get sample products for context
    const allProducts = await Product.find({ isAvailable: true })
      .select('title category tags price').limit(50).lean();

    if (allProducts.length === 0) return [];

    // Ask DeepSeek to pick recommendations
    const prompt = `You are helping recommend silk sarees.
Customer previously bought categories: ${boughtCategories.join(', ') || 'none yet'}.
Available products (JSON): ${JSON.stringify(allProducts.slice(0, 20))}.
Return a JSON array of up to ${limit} product _id strings to recommend. Only IDs, nothing else.`;

    const response = await inferenceService.generateSimple(prompt, { maxTokens: 256 });
    const ids = JSON.parse(response.match(/\[.*?\]/s)?.[0] || '[]');

    const recommended = await Product.find({ _id: { $in: ids }, isAvailable: true })
      .select('title imageUrl price category').lean();

    _cache.set(userId, recommended);
    setTimeout(() => _cache.delete(userId), 24 * 60 * 60 * 1000); // expire after 24h
    return recommended;
  } catch (err) {
    logger.warn(`[Recommendation] Failed for ${userId}: ${err.message}`);
    // Fallback: return latest products
    return Product.find({ isAvailable: true }).sort({ createdAt: -1 }).limit(limit)
      .select('title imageUrl price category').lean();
  }
}

function refreshAll() {
  _cache.clear();
  logger.info('[Recommendation] Cache cleared — will rebuild on next request');
}

module.exports = { getRecommendations, refreshAll };
