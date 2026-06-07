// server/models/CustomerNotification.js
'use strict';
const mongoose = require('mongoose');

const customerNotificationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: {
    type: String,
    enum: ['order_update', 'promotion', 'restock', 'flash_sale', 'system'],
    required: true,
  },
  title:   { type: String, required: true },
  message: { type: String, required: true },
  data:    { type: mongoose.Schema.Types.Mixed, default: {} }, // orderId, productId, etc.
  read:    { type: Boolean, default: false },
  readAt:  { type: Date },
}, { timestamps: true });

customerNotificationSchema.index({ userId: 1, read: 1 });
customerNotificationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('CustomerNotification', customerNotificationSchema);
