// server/models/FeatureSpec.js
// GROUP 7 — Customer feedback → structured feature spec → OpenHands PR.
// Rules: A-2 (owner approves before OpenHands implements)
const mongoose = require('mongoose');

const featureSpecSchema = new mongoose.Schema({
  feedback:        { type: String, required: true },
  source:          { type: String, enum: ['review', 'complaint', 'suggestion', 'manual'], default: 'review' },
  spec:            { type: String, default: '' },
  githubIssueUrl:  { type: String, default: '' },
  status:          { type: String, enum: ['pending', 'in_progress', 'implemented', 'rejected'], default: 'pending' },
  rejectedReason:  { type: String, default: '' },
  createdAt:       { type: Date, default: Date.now },
  updatedAt:       { type: Date, default: Date.now },
});

featureSpecSchema.index({ status: 1 });
featureSpecSchema.index({ createdAt: -1 });
module.exports = mongoose.model('FeatureSpec', featureSpecSchema);
