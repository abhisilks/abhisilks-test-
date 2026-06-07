// server/services/outfitService.js
'use strict';
const path   = require('path');
const { spawn } = require('child_process');
const logger = require('../utils/logger');

const SCRIPTS_DIR = path.join(__dirname, '../scripts');
const CACHE_TTL   = 24 * 60 * 60 * 1000; // 24h

async function isAvailable() {
  try {
    const avatarSvc = require('./avatarService');
    return await avatarSvc.isAvailable();
  } catch { return false; }
}

function runMiniCPM(args, timeoutMs = 60_000) {
  return new Promise(resolve => {
    const scriptPath = path.join(SCRIPTS_DIR, 'miniCPM_analyze.py');
    const proc = spawn('python3', [scriptPath, ...args], { timeout: timeoutMs });
    let stdout = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.on('close', () => {
      try { resolve(JSON.parse(stdout)); }
      catch { resolve({}); }
    });
    proc.on('error', () => resolve({}));
  });
}

async function analyzeProduct(productId) {
  try {
    const Product = require('../models/Product');
    const product = await Product.findById(productId).lean();
    if (!product) throw new Error('Product not found');

    const imageUrl = (product.images?.[0]?.url) || (product.image) || '';
    if (!imageUrl) return {};

    const result = await runMiniCPM(['--mode', 'outfit', '--image', imageUrl]);

    // Cache on product
    await Product.findByIdAndUpdate(productId, {
      outfitAnalysis:       result,
      outfitAnalysedAt:     new Date(),
    });

    return result;
  } catch (err) {
    logger.warn(`[Outfit] analyzeProduct error: ${err.message}`);
    return {};
  }
}

async function generateSuggestions(productId) {
  try {
    const Product = require('../models/Product');
    const product = await Product.findById(productId).lean();
    if (!product) return [];

    // Return cached if fresh
    if (product.outfitSuggestions?.length && product.outfitSuggestionsAt) {
      const age = Date.now() - new Date(product.outfitSuggestionsAt).getTime();
      if (age < CACHE_TTL) return product.outfitSuggestions;
    }

    // Get or run analysis
    let analysis = product.outfitAnalysis || {};
    if (!analysis.colors) analysis = await analyzeProduct(productId);

    // Query complementary products
    const suggestions = [];

    // Blouses — 3 max
    const blouses = await Product.find({
      category:  { $regex: /blouse/i },
      isActive:  true,
      _id:       { $ne: product._id },
    }).limit(3).lean();

    for (const b of blouses) {
      suggestions.push({
        type:      'blouse',
        productId: b._id,
        name:      b.title || b.name,
        price:     b.price,
        imageUrl:  b.images?.[0]?.url || b.image || '',
        reason:    'Complementary blouse for this saree',
      });
    }

    // Jewellery — 3 max
    const jewellery = await Product.find({
      category:  { $regex: /jewel|necklace|earring/i },
      isActive:  true,
      _id:       { $ne: product._id },
    }).limit(3).lean();

    for (const j of jewellery) {
      suggestions.push({
        type:      'jewellery',
        productId: j._id,
        name:      j.title || j.name,
        price:     j.price,
        imageUrl:  j.images?.[0]?.url || j.image || '',
        reason:    'Traditional jewellery pairing',
      });
    }

    // Accessories — 2 max
    const accessories = await Product.find({
      category:  { $regex: /accessory|accessories|bag|clutch/i },
      isActive:  true,
      _id:       { $ne: product._id },
    }).limit(2).lean();

    for (const a of accessories) {
      suggestions.push({
        type:      'accessory',
        productId: a._id,
        name:      a.title || a.name,
        price:     a.price,
        imageUrl:  a.images?.[0]?.url || a.image || '',
        reason:    'Matching accessory',
      });
    }

    // Cache on product
    await Product.findByIdAndUpdate(productId, {
      outfitSuggestions:   suggestions,
      outfitSuggestionsAt: new Date(),
    });

    return suggestions;
  } catch (err) {
    logger.error(`[Outfit] generateSuggestions error: ${err.message}`);
    return [];
  }
}

module.exports = { isAvailable, analyzeProduct, generateSuggestions };
