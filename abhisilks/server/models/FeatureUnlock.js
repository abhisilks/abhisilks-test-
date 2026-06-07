// server/models/FeatureUnlock.js
// Feature unlock system — seeded once, status updated via metricsService triggers.
'use strict';
const mongoose = require('mongoose');

const featureUnlockSchema = new mongoose.Schema({
  featureName: { type: String, required: true, unique: true },
  team: {
    type: String,
    enum: ['marketing', 'customer', 'operations', 'intelligence', 'scale'],
    required: true,
  },
  phase:       { type: Number, required: true },
  displayName: { type: String, required: true },
  description: { type: String },
  whyItMatters:{ type: String },
  icon:        { type: String },

  requirements: {
    minRevenue:   { type: Number, default: 0 },
    minCustomers: { type: Number, default: 0 },
    minTurnover:  { type: Number, default: 0 },
  },

  monthlyCost:    { type: Number, default: 0 },
  costType:       { type: String, enum: ['free', 'wallet', 'colab', 'paid'], default: 'free' },
  infrastructure: { type: String },

  isUnlocked:         { type: Boolean, default: false },
  autoUnlockEligible: { type: Boolean, default: false },
  unlockedAt:         { type: Date },
  unlockedBy:         { type: String, enum: ['owner', 'auto_system'] },
  ownerNotes:         { type: String },

  dependsOn:        [{ type: String }],
  requiredServices: [{ type: String }],
}, { timestamps: true });

module.exports = mongoose.model('FeatureUnlock', featureUnlockSchema);
