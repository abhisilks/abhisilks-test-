// server/models/Order.js
const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber:  { type: String, unique: true },
  user:         { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  customerInfo: {
    name:    String,
    email:   String,
    phone:   { type: String, default: '' },
    address: String,
    city:    String,
    state:   String,
    pincode: String,
  },
  items: [{
    product:  { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    title:    String,
    price:    Number,
    quantity: Number,
    imageUrl: String,
  }],
  totalAmount:        { type: Number, required: true },
  paymentMethod:      { type: String, default: 'COD' },
  paymentStatus:      { type: String, enum: ['pending', 'paid', 'failed', 'refunded', 'refund_pending'], default: 'pending' },
  status: {
    type:    String,
    enum:    ['placed', 'confirmed', 'packed', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'placed',
  },
  razorpayOrderId:   { type: String, default: '' },
  razorpayPaymentId: { type: String, default: '' },
  deliveredAt:       { type: Date },
  returnWindowEnd:   { type: Date },
  isUnboxed:          { type: Boolean, default: false },
  unboxingVideo:      { type: String, default: '' },
  unboxingRecordedAt: { type: Date },
  notes:              { type: String, default: '' },
  createdAt:          { type: Date, default: Date.now },
  updatedAt:          { type: Date, default: Date.now },
});

orderSchema.pre('save', function (next) {
  if (!this.orderNumber)
    this.orderNumber = 'AS' + Date.now() + Math.floor(Math.random() * 1000);
  next();
});

// Indexes
orderSchema.index({ user: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ orderNumber: 1 });

module.exports = mongoose.model('Order', orderSchema);
