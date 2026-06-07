// server/models/DeliveryPrediction.js
// Stores per-order delivery prediction data for analytics and AI learning.
const mongoose = require('mongoose');

const deliveryPredictionSchema = new mongoose.Schema({
  orderId:        { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  customerPincode:{ type: String, required: true },
  weaverPincode:  { type: String, default: '' },
  ownerPincode:   { type: String, default: '500001' },  // Hyderabad default
  inStock:        { type: Boolean, default: true },     // was item in stock at order time?
  courierDays:    { type: Number, default: 5 },
  weaverDays:     { type: Number, default: 0 },         // 0 if in stock
  estimatedDays:  { type: Number, required: true },
  estimatedDate:  { type: Date, required: true },
  actualDate:     { type: Date },                       // filled when delivered
  accuracy:       { type: Number },                     // (estimated - actual) in days
  courierUsed:    { type: String, default: 'India Post' },
  notes:          { type: String, default: '' },
  createdAt:      { type: Date, default: Date.now },
});

deliveryPredictionSchema.index({ orderId: 1 });
deliveryPredictionSchema.index({ customerPincode: 1 });
module.exports = mongoose.model('DeliveryPrediction', deliveryPredictionSchema);
