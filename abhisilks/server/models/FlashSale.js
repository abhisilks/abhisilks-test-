// server/models/FlashSale.js — Section B9. Disabled until ENABLE_FLASH_SALES=true.
const mongoose = require('mongoose');

const flashSaleSchema = new mongoose.Schema({
  name:     { type: String, required: true },
  products: [{
    productId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    salePrice:     { type: Number, required: true },
    originalPrice: { type: Number, required: true },
  }],
  startsAt:        { type: Date, required: true },
  endsAt:          { type: Date, required: true },
  maxOrdersPerUser:{ type: Number, default: 1 },
  isActive:        { type: Boolean, default: false },
  createdAt:       { type: Date, default: Date.now },
});

flashSaleSchema.index({ isActive: 1, startsAt: 1, endsAt: 1 });
module.exports = mongoose.model('FlashSale', flashSaleSchema);
