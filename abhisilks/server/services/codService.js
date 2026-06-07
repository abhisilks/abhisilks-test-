// server/services/codService.js
// Section B — COD validation. Disabled until ₹30L turnover (abhisilks-rules.txt).
'use strict';

const TurnoverTracker = require('../models/TurnoverTracker');
const Order           = require('../models/Order');
const logger          = require('../utils/logger');

const COD_TURNOVER_THRESHOLD = 3_000_000; // ₹30L
const COD_MAX_AMOUNT         = 5000;      // ₹5000 max COD order
const SERVICEABLE_STATES     = ['Telangana', 'Andhra Pradesh', 'Karnataka', 'Maharashtra'];

async function validateCOD(userId, amount, pincode, state) {
  // Check feature flag
  if (process.env.ENABLE_COD !== 'true') {
    return { allowed: false, reason: 'COD not yet enabled — available after ₹30L turnover' };
  }

  // Check turnover
  const tracker = await TurnoverTracker.findOne().sort({ createdAt: -1 }).lean();
  const turnover = tracker?.totalRevenue || 0;
  if (turnover < COD_TURNOVER_THRESHOLD) {
    const remaining = ((COD_TURNOVER_THRESHOLD - turnover) / 100000).toFixed(1);
    return { allowed: false, reason: `COD enabled after ₹30L turnover. ₹${remaining}L remaining.` };
  }

  // Check amount limit
  if (amount > COD_MAX_AMOUNT) {
    return { allowed: false, reason: `COD limited to ₹${COD_MAX_AMOUNT}` };
  }

  // Check state serviceability
  if (state && !SERVICEABLE_STATES.includes(state)) {
    return { allowed: false, reason: 'COD not available in your state yet' };
  }

  // Check previous defaults
  const defaults = await Order.countDocuments({
    'customerInfo.userId': userId,
    paymentMethod: 'cod',
    status: 'returned',
    returnReason: { $regex: /refused|not picked up/i },
  });
  if (defaults > 0) {
    return { allowed: false, reason: 'COD unavailable due to previous non-delivery' };
  }

  logger.info(`[COD] Allowed for user ${userId}, amount ₹${amount}`);
  return { allowed: true };
}

module.exports = { validateCOD };
