// server/models/BusinessMetrics.js
// Singleton document tracking revenue, customers, and turnover for feature unlock triggers.
'use strict';
const mongoose = require('mongoose');

const businessMetricsSchema = new mongoose.Schema({
  singleton: { type: String, default: 'main', unique: true },

  // Lifetime totals
  totalRevenue:   { type: Number, default: 0 }, // net after Razorpay 2% fee
  totalCustomers: { type: Number, default: 0 }, // unique customers with ≥1 completed order
  totalTurnover:  { type: Number, default: 0 }, // gross sales value before deductions

  // Current month
  monthlyRevenue:   { type: Number, default: 0 },
  monthlyCustomers: { type: Number, default: 0 },
  monthlyTurnover:  { type: Number, default: 0 },

  lastResetAt: { type: Date },
  updatedAt:   { type: Date, default: Date.now },
});

module.exports = mongoose.model('BusinessMetrics', businessMetricsSchema);
