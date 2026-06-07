// server/services/searchService.js
// Section B — Semantic product search using onyx vector search.
// Understands natural language: "red wedding saree under ₹5000"
'use strict';

const Product       = require('../models/Product');
const onyxService   = require('./onyxService');
const inferenceService = require('./inferenceService');
const logger        = require('../utils/logger');

async function semanticSearch(query, language = 'en', limit = 20) {
  try {
    // Try onyx vector search first
    const onyxResults = await onyxService.searchKnowledge(query, language);
    const productRefs = onyxResults
      .filter(r => r.source?.startsWith('product:'))
      .map(r => r.source.replace('product:', ''));

    if (productRefs.length > 0) {
      const products = await Product.find({
        $or: [
          { _id: { $in: productRefs } },
          { title: { $in: productRefs } },
        ],
        isAvailable: true,
      }).limit(limit).lean();
      if (products.length > 0) return products;
    }
  } catch {
    // Fall through to DB search
  }

  // Parse structured filters with inference
  let filters = {};
  try {
    const parsePrompt = `Parse this product search query into JSON filters.
Query: "${query}"
Output JSON with keys: color, maxPrice, minPrice, category, occasion. Use null for missing fields.
Example: {"color":"red","maxPrice":5000,"category":"saree","occasion":"wedding"}`;
    const parsed = await inferenceService.generateSimple(parsePrompt, { maxTokens: 128 });
    const match = parsed.match(/\{.*\}/s);
    if (match) filters = JSON.parse(match[0]);
  } catch { /* use empty filters */ }

  // Build MongoDB query
  const dbQuery = { isAvailable: true };
  if (filters.maxPrice) dbQuery.price = { $lte: filters.maxPrice };
  if (filters.minPrice) dbQuery.price = { ...dbQuery.price, $gte: filters.minPrice };
  if (filters.category) dbQuery.category = { $regex: filters.category, $options: 'i' };
  if (filters.color)    dbQuery.$or = [
    { title: { $regex: filters.color, $options: 'i' } },
    { description: { $regex: filters.color, $options: 'i' } },
    { tags: { $in: [new RegExp(filters.color, 'i')] } },
  ];

  const results = await Product.find(dbQuery).limit(limit).lean();

  // Fallback: text search
  if (results.length === 0) {
    return Product.find({
      isAvailable: true,
      $or: [
        { title: { $regex: query, $options: 'i' } },
        { description: { $regex: query.split(' ')[0], $options: 'i' } },
      ],
    }).limit(limit).lean();
  }

  return results;
}

module.exports = { semanticSearch };
