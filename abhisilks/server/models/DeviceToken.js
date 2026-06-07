// server/models/DeviceToken.js — Section C (Push Notifications)
const mongoose = require('mongoose');

const deviceTokenSchema = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  fcmToken:  { type: String, required: true },
  role:      { type: String, enum: ['owner', 'father', 'mother', 'customer'], default: 'customer' },
  platform:  { type: String, enum: ['android', 'ios', 'web'], default: 'android' },
  createdAt: { type: Date, default: Date.now },
  lastUsed:  { type: Date, default: Date.now },
});

deviceTokenSchema.index({ userId: 1 });
deviceTokenSchema.index({ role: 1 });
deviceTokenSchema.index({ fcmToken: 1 }, { unique: true, sparse: true });
module.exports = mongoose.model('DeviceToken', deviceTokenSchema);
