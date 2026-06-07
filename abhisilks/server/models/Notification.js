// server/models/Notification.js
// Every WhatsApp/email/SMS message sent is logged here.
// n8n reads this collection to avoid duplicate sends and for analytics.
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  type:       { type: String, enum: ['whatsapp','email','sms','voice'], required: true },
  to:         { type: String, required: true },  // phone or email
  channel:    { type: String, default: '' },     // 'order_confirm','delay','return_update' etc.
  orderId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  templateId: { type: String, default: '' },
  message:    { type: String, default: '' },
  status:     { type: String, enum: ['queued','sent','failed','delivered'], default: 'queued' },
  externalId: { type: String, default: '' },     // Meta message ID / Twilio SID
  error:      { type: String, default: '' },
  language:   { type: String, enum: ['en','hi','te'], default: 'en' },
  sentAt:     { type: Date },
  createdAt:  { type: Date, default: Date.now },
});

notificationSchema.index({ orderId: 1 });
notificationSchema.index({ userId: 1 });
notificationSchema.index({ status: 1 });
notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ channel: 1, orderId: 1 }); // prevent duplicate channel sends

module.exports = mongoose.model('Notification', notificationSchema);
