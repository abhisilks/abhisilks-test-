// server/models/AnalyticsEvent.js — Section A8
const mongoose = require('mongoose');

const analyticsEventSchema = new mongoose.Schema({
  event:     { type: String, required: true },
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  sessionId: { type: String, default: '' },
  platform:  { type: String, enum: ['web', 'android', 'ios', 'pwa'], default: 'web' },
  page:      { type: String, default: '' },
  data:      { type: mongoose.Schema.Types.Mixed, default: {} },
  timestamp: { type: Date, default: Date.now },
});

analyticsEventSchema.index({ event: 1, timestamp: -1 });
analyticsEventSchema.index({ userId: 1, timestamp: -1 });
analyticsEventSchema.index({ timestamp: -1 });
module.exports = mongoose.model('AnalyticsEvent', analyticsEventSchema);
