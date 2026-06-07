// server/models/Return.js
const mongoose = require('mongoose');

const returnSchema = new mongoose.Schema({
  returnId:       { type: String, unique: true },
  order:          { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  user:           { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  orderNumber:    String,
  customerInfo:   Object,
  items:          Array,
  totalAmount:    Number,
  reason:         { type: String, required: true },
  returnStatus: {
    type:    String,
    enum:    ['pending', 'under_review', 'approved', 'rejected', 'pickup_scheduled', 'refunded'],
    default: 'pending',
  },
  unboxingVideo:  { type: String, default: '' },
  conditionVideo: { type: String, default: '' },
  agreedToTerms:  { type: Boolean, default: false },
  courierName:    { type: String, default: '' },
  trackingNumber: { type: String, default: '' },
  refundAmount:   Number,
  adminNotes:     { type: String, default: '' },
  adminAction:    { type: String, enum: ['', 'accepted', 'rejected'], default: '' },
  createdAt:      { type: Date, default: Date.now },
  updatedAt:      { type: Date, default: Date.now },
});

returnSchema.index({ user: 1 });
returnSchema.index({ returnStatus: 1 });
returnSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Return', returnSchema);
