// server/models/ErrorLog.js — Section E7
const mongoose = require('mongoose');

const errorLogSchema = new mongoose.Schema({
  error:      { type: String, required: true },
  stack:      { type: String, default: '' },
  page:       { type: String, default: '' },
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  platform:   { type: String, enum: ['web', 'android', 'ios', 'pwa', 'server'], default: 'web' },
  appVersion: { type: String, default: '' },
  timestamp:  { type: Date, default: Date.now },
});

errorLogSchema.index({ timestamp: -1 });
errorLogSchema.index({ userId: 1 });
module.exports = mongoose.model('ErrorLog', errorLogSchema);
