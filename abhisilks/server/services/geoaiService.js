// server/services/geoaiService.js
'use strict';
const logger = require('../utils/logger');

function isAvailable() {
  return !!process.env.GEOAI_ENABLED && process.env.GEOAI_ENABLED !== 'false';
}

async function analyzeCustomerGeography() {
  if (!isAvailable()) return { available: false };
  try {
    const Order = require('../models/Order');
    const orders = await Order.find({
      'deliveryAddress.pincode': { $exists: true },
    }).select('deliveryAddress totalAmount').lean();

    const byState = {};
    for (const o of orders) {
      const state = o.deliveryAddress?.state || 'Unknown';
      if (!byState[state]) byState[state] = { state, orders: 0, revenue: 0 };
      byState[state].orders  += 1;
      byState[state].revenue += o.totalAmount || 0;
    }

    const regions = Object.values(byState).sort((a, b) => b.orders - a.orders);

    // Save to analytics
    try {
      const AnalyticsEvent = require('../models/AnalyticsEvent');
      await AnalyticsEvent.create({
        event:     'geo_analysis',
        data:      { regions },
        timestamp: new Date(),
      });
    } catch {}

    return { regions };
  } catch (err) {
    logger.error(`[GeoAI] analyzeCustomerGeography error: ${err.message}`);
    return { available: false, error: err.message };
  }
}

async function detectAnomalousLocation(orderData) {
  if (!isAvailable()) return { suspicious: false };
  try {
    const Order = require('../models/Order');
    const userId = orderData.userId;
    if (!userId) return { suspicious: false };

    const pastOrders = await Order.find({ userId })
      .select('deliveryAddress')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    if (!pastOrders.length) return { suspicious: false };

    const pastStates = new Set(pastOrders.map(o => o.deliveryAddress?.state).filter(Boolean));
    const newState   = orderData.deliveryAddress?.state;

    if (newState && pastStates.size > 0 && !pastStates.has(newState)) {
      return { suspicious: true, reason: `Delivery to new state: ${newState}` };
    }

    return { suspicious: false };
  } catch (err) {
    logger.warn(`[GeoAI] detectAnomalousLocation error: ${err.message}`);
    return { suspicious: false };
  }
}

module.exports = { isAvailable, analyzeCustomerGeography, detectAnomalousLocation };
