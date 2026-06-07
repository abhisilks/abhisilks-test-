// server/services/featureUnlockService.js
// Feature unlock gate — checks metrics, auto-unlocks eligible features.
// Rules: auto-unlock only for autoUnlockEligible features; paid/complex require owner.
'use strict';

const logger = require('../utils/logger');

// In-memory cache for isUnlocked checks
const cache = new Map(); // featureName -> { value: bool, expiresAt: ms }
const CACHE_TTL = 60000; // 60 seconds

function getCached(featureName) {
  const entry = cache.get(featureName);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { cache.delete(featureName); return null; }
  return entry.value;
}

function setCached(featureName, value) {
  cache.set(featureName, { value, expiresAt: Date.now() + CACHE_TTL });
}

function clearCache(featureName) {
  if (featureName) cache.delete(featureName);
  else cache.clear();
}

async function isUnlocked(featureName) {
  const cached = getCached(featureName);
  if (cached !== null) return cached;

  const FeatureUnlock = require('../models/FeatureUnlock');
  const feature = await FeatureUnlock.findOne({ featureName }).lean();
  const value = feature ? feature.isUnlocked : false;
  setCached(featureName, value);
  return value;
}

async function checkAutoUnlocks() {
  try {
    const FeatureUnlock    = require('../models/FeatureUnlock');
    const BusinessMetrics  = require('../models/BusinessMetrics');
    const AgentApproval    = require('../models/AgentApproval');

    const metrics  = await BusinessMetrics.findOne({ singleton: 'main' }).lean();
    if (!metrics) return;

    const eligible = await FeatureUnlock.find({
      isUnlocked: false,
      autoUnlockEligible: true,
    }).lean();

    for (const feature of eligible) {
      const { minRevenue, minCustomers, minTurnover } = feature.requirements;

      // Check metrics
      if (
        metrics.totalRevenue   < minRevenue   ||
        metrics.totalCustomers < minCustomers ||
        metrics.totalTurnover  < minTurnover
      ) continue;

      // Check all dependencies are unlocked
      let depsOk = true;
      for (const dep of feature.dependsOn || []) {
        if (!(await isUnlocked(dep))) { depsOk = false; break; }
      }
      if (!depsOk) continue;

      // Auto-unlock
      await FeatureUnlock.updateOne(
        { featureName: feature.featureName },
        { isUnlocked: true, unlockedAt: new Date(), unlockedBy: 'auto_system' }
      );
      clearCache(feature.featureName);

      await AgentApproval.create({
        type: 'custom', status: 'pending',
        title: `${feature.icon} ${feature.displayName} auto-unlocked!`,
        description: `Requirements met. ${feature.whyItMatters} This feature is now active.`,
        payload: { kind: 'feature_auto_unlocked', featureName: feature.featureName },
        channel: 'owner',
      }).catch(() => {});

      logger.info(`[FeatureUnlock] Auto-unlocked: ${feature.featureName}`);
    }
  } catch (err) {
    logger.warn('[FeatureUnlock] checkAutoUnlocks error:', err.message);
  }
}

async function unlockFeature(featureName, ownerEmail, notes) {
  const FeatureUnlock = require('../models/FeatureUnlock');
  const AgentApproval = require('../models/AgentApproval');

  const feature = await FeatureUnlock.findOne({ featureName });
  if (!feature) return { success: false, error: 'Feature not found' };

  // Check dependencies
  for (const dep of feature.dependsOn || []) {
    if (!(await isUnlocked(dep))) {
      return { success: false, error: `Unlock ${dep} first` };
    }
  }

  feature.isUnlocked  = true;
  feature.unlockedAt  = new Date();
  feature.unlockedBy  = 'owner';
  feature.ownerNotes  = notes || '';
  await feature.save();
  clearCache(featureName);

  await AgentApproval.create({
    type: 'custom', status: 'pending',
    title: `${feature.icon} ${feature.displayName} unlocked`,
    description: `${feature.description} is now active.`,
    payload: { kind: 'feature_unlocked', featureName },
    channel: 'owner',
  }).catch(() => {});

  logger.info(`[FeatureUnlock] Owner unlocked: ${featureName}`);
  return { success: true, feature };
}

async function lockFeature(featureName, reason) {
  const FeatureUnlock = require('../models/FeatureUnlock');
  await FeatureUnlock.updateOne({ featureName }, { isUnlocked: false });
  clearCache(featureName);
  logger.info(`[FeatureUnlock] Locked: ${featureName}, reason: ${reason}`);
  return { success: true };
}

async function getTeamStatus() {
  const FeatureUnlock = require('../models/FeatureUnlock');
  const features = await FeatureUnlock.find({}).sort({ phase: 1, featureName: 1 }).lean();

  const teams = {};
  for (const f of features) {
    if (!teams[f.team]) {
      teams[f.team] = { name: f.team, phase: f.phase, unlocked: 0, total: 0, features: [] };
    }
    teams[f.team].total++;
    if (f.isUnlocked) teams[f.team].unlocked++;
    teams[f.team].features.push(f);
  }

  return Object.values(teams).sort((a, b) => a.phase - b.phase);
}

async function getReadyToUnlock() {
  const FeatureUnlock   = require('../models/FeatureUnlock');
  const BusinessMetrics = require('../models/BusinessMetrics');

  const metrics  = await BusinessMetrics.findOne({ singleton: 'main' }).lean() || {};
  const locked   = await FeatureUnlock.find({ isUnlocked: false }).lean();

  const ready = [];
  for (const f of locked) {
    const { minRevenue, minCustomers, minTurnover } = f.requirements;
    if (
      (metrics.totalRevenue   || 0) >= minRevenue   &&
      (metrics.totalCustomers || 0) >= minCustomers &&
      (metrics.totalTurnover  || 0) >= minTurnover
    ) {
      let depsOk = true;
      for (const dep of f.dependsOn || []) {
        if (!(await isUnlocked(dep))) { depsOk = false; break; }
      }
      if (depsOk) ready.push(f);
    }
  }
  return ready;
}

async function getNextUnlocks(limit = 3) {
  const FeatureUnlock   = require('../models/FeatureUnlock');
  const BusinessMetrics = require('../models/BusinessMetrics');

  const metrics  = await BusinessMetrics.findOne({ singleton: 'main' }).lean() || {};
  const locked   = await FeatureUnlock.find({ isUnlocked: false }).lean();

  function pct(current, required) {
    if (required === 0) return 100;
    return Math.min(100, Math.floor((current / required) * 100));
  }

  const withProgress = locked.map(f => {
    const { minRevenue, minCustomers, minTurnover } = f.requirements;
    const rPct = pct(metrics.totalRevenue   || 0, minRevenue);
    const cPct = pct(metrics.totalCustomers || 0, minCustomers);
    const tPct = pct(metrics.totalTurnover  || 0, minTurnover);
    return { ...f, overallPercent: Math.min(rPct, cPct, tPct) };
  });

  return withProgress
    .sort((a, b) => b.overallPercent - a.overallPercent)
    .slice(0, limit);
}

module.exports = {
  isUnlocked,
  checkAutoUnlocks,
  unlockFeature,
  lockFeature,
  getTeamStatus,
  getReadyToUnlock,
  getNextUnlocks,
  clearCache,
};
