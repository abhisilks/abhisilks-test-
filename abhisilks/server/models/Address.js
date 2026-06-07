// server/models/Address.js — Section B5
const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  userId:               { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  label:                { type: String, default: 'Home' },
  fullName:             { type: String, required: true },
  phone:                { type: String, default: '' },
  line1:                { type: String, required: true },
  line2:                { type: String, default: '' },
  city:                 { type: String, required: true },
  state:                { type: String, required: true },
  pincode:              { type: String, required: true },
  isDefault:            { type: Boolean, default: false },
  deliveryInstructions: { type: String, default: '' },
  createdAt:            { type: Date, default: Date.now },
});

addressSchema.index({ userId: 1 });
module.exports = mongoose.model('Address', addressSchema);
