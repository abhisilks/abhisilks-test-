// server/models/TurnoverTracker.js
// Single-document tracker for cumulative sales + milestone logic.
// Rules: F-8 (COD at ₹30L), B-6 (COD milestone alert), B-7 (celebration milestones)
const mongoose = require('mongoose');

const MILESTONES_PAISE = [
  100_000_00,     // ₹1L
  500_000_00,     // ₹5L
  1_000_000_00,   // ₹10L
  2_000_000_00,   // ₹20L
  2_500_000_00,   // ₹25L
  3_000_000_00,   // ₹30L — COD milestone
  5_000_000_00,   // ₹50L
  10_000_000_00,  // ₹1Cr
];

const turnoverTrackerSchema = new mongoose.Schema({
  // Singleton document
  singleton: { type: String, default: 'main', unique: true },

  // Running totals in paise
  totalRevenuePaise:      { type: Number, default: 0 },
  totalOrdersCount:       { type: Number, default: 0 },
  totalCancelledPaise:    { type: Number, default: 0 },

  // COD milestone status (F-8, B-6)
  codUnlockThresholdPaise:{ type: Number, default: 3_000_000_00 }, // ₹30L
  codEligible:            { type: Boolean, default: false },   // threshold reached, owner must enable manually
  codEnabled:             { type: Boolean, default: false },   // owner manually enabled
  codEligibleAt:          { type: Date },

  // Milestones already celebrated (store paise values that have been alerted)
  celebratedMilestonesPaise: [{ type: Number }],

  // Milestones list for reference
  milestonesPaise: { type: [Number], default: MILESTONES_PAISE },

  lastOrderId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  lastUpdatedAt:  { type: Date, default: Date.now },
});

module.exports = mongoose.model('TurnoverTracker', turnoverTrackerSchema);
