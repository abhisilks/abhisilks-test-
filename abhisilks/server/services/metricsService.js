// server/services/metricsService.js
// Records sales into BusinessMetrics and triggers auto-unlock checks.
// Called after every confirmed payment.
'use strict';

const logger = require('../utils/logger');

async function recordSale(amount, customerId) {
  try {
    const BusinessMetrics        = require('../models/BusinessMetrics');
    const Order                  = require('../models/Order');
    const featureUnlockService   = require('./featureUnlockService');

    // Razorpay charges 2% — net revenue to wallet
    const revenue = amount * 0.98;

    // Check if this customer has completed any prior orders
    let isNewCustomer = false;
    if (customerId) {
      const priorOrders = await Order.countDocuments({
        userId: customerId,
        status: { $in: ['paid', 'delivered'] },
      });
      // countDocuments includes the current order that just became paid;
      // if count === 1 it's their first completed order
      isNewCustomer = priorOrders <= 1;
    }

    const inc = {
      totalTurnover:   amount,
      monthlyTurnover: amount,
      totalRevenue:    revenue,
      monthlyRevenue:  revenue,
    };
    if (isNewCustomer) {
      inc.totalCustomers   = 1;
      inc.monthlyCustomers = 1;
    }

    const updated = await BusinessMetrics.findOneAndUpdate(
      { singleton: 'main' },
      { $inc: inc, $set: { updatedAt: new Date() } },
      { new: true, upsert: true }
    );

    // Trigger auto-unlock check (non-blocking)
    featureUnlockService.checkAutoUnlocks().catch(err =>
      logger.warn('[Metrics] checkAutoUnlocks failed:', err.message)
    );

    return updated;
  } catch (err) {
    logger.warn('[Metrics] recordSale failed (non-critical):', err.message);
  }
}

async function getMetrics() {
  const BusinessMetrics = require('../models/BusinessMetrics');
  return BusinessMetrics.findOne({ singleton: 'main' }).lean();
}

async function resetMonthlyStats() {
  const BusinessMetrics = require('../models/BusinessMetrics');
  await BusinessMetrics.findOneAndUpdate(
    { singleton: 'main' },
    {
      $set: {
        monthlyRevenue:   0,
        monthlyCustomers: 0,
        monthlyTurnover:  0,
        lastResetAt:      new Date(),
        updatedAt:        new Date(),
      },
    },
    { upsert: true }
  );
  logger.info('[Metrics] Monthly stats reset');
}

async function getUnlockProgress() {
  const FeatureUnlock   = require('../models/FeatureUnlock');
  const BusinessMetrics = require('../models/BusinessMetrics');

  const metrics = await BusinessMetrics.findOne({ singleton: 'main' }).lean() || {};
  const locked  = await FeatureUnlock.find({ isUnlocked: false }).lean();

  function pct(current, required) {
    if (required === 0) return 100;
    return Math.min(100, Math.floor((current / required) * 100));
  }

  return locked.map(f => {
    const { minRevenue, minCustomers, minTurnover } = f.requirements;
    const rPct = pct(metrics.totalRevenue   || 0, minRevenue);
    const cPct = pct(metrics.totalCustomers || 0, minCustomers);
    const tPct = pct(metrics.totalTurnover  || 0, minTurnover);
    const overallPercent = Math.min(rPct, cPct, tPct);

    return {
      featureName:  f.featureName,
      displayName:  f.displayName,
      icon:         f.icon,
      team:         f.team,
      progress: {
        revenue:   { current: metrics.totalRevenue   || 0, required: minRevenue,   percent: rPct },
        customers: { current: metrics.totalCustomers || 0, required: minCustomers, percent: cPct },
        turnover:  { current: metrics.totalTurnover  || 0, required: minTurnover,  percent: tPct },
        overallPercent,
      },
      readyToUnlock: overallPercent === 100,
    };
  });
}

module.exports = { recordSale, getMetrics, resetMonthlyStats, getUnlockProgress };
