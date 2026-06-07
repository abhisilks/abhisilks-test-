// server/models/NotificationPreference.js — Section B23
const mongoose = require('mongoose');

const notificationPreferenceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  email: {
    orderUpdates:    { type: Boolean, default: true },
    promotions:      { type: Boolean, default: true },
    wishlistRestock: { type: Boolean, default: true },
    flashSales:      { type: Boolean, default: false },
  },
  push: {
    orderUpdates:    { type: Boolean, default: true },
    promotions:      { type: Boolean, default: false },
    wishlistRestock: { type: Boolean, default: true },
    flashSales:      { type: Boolean, default: false },
    newArrivals:     { type: Boolean, default: false },
  },
  whatsapp: {
    orderUpdates:    { type: Boolean, default: true },
    promotions:      { type: Boolean, default: false },
  },
  updatedAt: { type: Date, default: Date.now },
});

notificationPreferenceSchema.index({ userId: 1 });
module.exports = mongoose.model('NotificationPreference', notificationPreferenceSchema);
