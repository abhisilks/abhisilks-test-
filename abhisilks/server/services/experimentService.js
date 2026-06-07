// server/services/experimentService.js
// Section B — A/B experiments. Consistent per-user assignment (same user = same variant).
'use strict';

const crypto     = require('crypto');
const Experiment = require('../models/Experiment');
const logger     = require('../utils/logger');

function _assignVariant(userId, experimentName, variants) {
  // Hash userId + experiment name for deterministic assignment
  const hash = crypto
    .createHash('md5')
    .update(`${userId}:${experimentName}`)
    .digest('hex');
  const bucket = parseInt(hash.slice(0, 8), 16) % 100;

  let cumulative = 0;
  for (const variant of variants) {
    cumulative += variant.weight || (100 / variants.length);
    if (bucket < cumulative) return variant.name;
  }
  return variants[variants.length - 1].name;
}

async function getVariant(userId, experimentName) {
  try {
    const experiment = await Experiment.findOne({ name: experimentName, isActive: true }).lean();
    if (!experiment) return 'control';

    const variant = _assignVariant(userId, experimentName, experiment.variants || [
      { name: 'control', weight: 50 },
      { name: 'treatment', weight: 50 },
    ]);

    logger.debug(`[Experiment] ${userId} → ${experimentName}: ${variant}`);
    return variant;
  } catch (err) {
    logger.warn(`[Experiment] Error: ${err.message}`);
    return 'control';
  }
}

module.exports = { getVariant };
