// server/models/Webhook.js — Section E3
const mongoose = require('mongoose');

const webhookSchema = new mongoose.Schema({
  url:          { type: String, required: true },
  events:       [{ type: String }],
  secret:       { type: String, default: '' },
  isActive:     { type: Boolean, default: true },
  failureCount: { type: Number, default: 0 },
  lastTriggeredAt: { type: Date },
  createdAt:    { type: Date, default: Date.now },
});

webhookSchema.index({ isActive: 1 });
module.exports = mongoose.model('Webhook', webhookSchema);
