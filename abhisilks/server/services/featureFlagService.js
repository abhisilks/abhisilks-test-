// server/services/featureFlagService.js
// Section B — Feature flags. Checks FeatureFlag collection, defaults false.
'use strict';

const FeatureFlag = require('../models/FeatureFlag');
const logger      = require('../utils/logger');

// In-memory cache with 60s TTL
const _cache     = new Map();
const CACHE_TTL  = 60_000;

async function isEnabled(flagName, userId = null) {
  // Check env var first (fast path)
  const envKey = `ENABLE_${flagName.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;
  if (process.env[envKey] === 'true') return true;
  if (process.env[envKey] === 'false') return false;

  const cacheKey = `${flagName}:${userId || '_global'}`;
  const cached   = _cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL) return cached.value;

  try {
    const flag = await FeatureFlag.findOne({ name: flagName }).lean();
    if (!flag) {
      _cache.set(cacheKey, { value: false, at: Date.now() });
      return false;
    }

    // User-specific override
    if (userId && flag.userOverrides) {
      const override = flag.userOverrides.find(o => o.userId?.toString() === userId.toString());
      if (override) {
        _cache.set(cacheKey, { value: override.enabled, at: Date.now() });
        return override.enabled;
      }
    }

    _cache.set(cacheKey, { value: flag.enabled, at: Date.now() });
    return flag.enabled;
  } catch (err) {
    logger.warn(`[FeatureFlag] Error reading ${flagName}: ${err.message}`);
    return false;
  }
}

function clearCache() { _cache.clear(); }

module.exports = { isEnabled, clearCache };
