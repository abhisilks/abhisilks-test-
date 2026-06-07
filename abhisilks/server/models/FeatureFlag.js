// server/models/FeatureFlag.js — Section E5
// Owner toggles from /owner/system. All flags default false.
const mongoose = require('mongoose');

const featureFlagSchema = new mongoose.Schema({
  name:               { type: String, required: true, unique: true },
  isEnabled:          { type: Boolean, default: false },
  enabledFor:         [{ type: String }],  // specific user IDs or 'all'
  enabledPercentage:  { type: Number, default: 0, min: 0, max: 100 },
  description:        { type: String, default: '' },
  updatedBy:          { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  updatedAt:          { type: Date, default: Date.now },
});

featureFlagSchema.index({ name: 1 });
module.exports = mongoose.model('FeatureFlag', featureFlagSchema);
