// server/models/Weaver.js
const mongoose = require('mongoose');

const weaverSchema = new mongoose.Schema({
  name:         { type: String, required: true, trim: true },
  phone:        { type: String, default: '' },   // WhatsApp number
  whatsapp:     { type: String, default: '' },   // can differ from phone
  village:      { type: String, default: '' },
  district:     { type: String, default: '' },
  state:        { type: String, default: '' },
  pincode:      { type: String, default: '' },
  specialty:    [{ type: String }],              // ['Kanjivaram','Banarasi']
  story:        { type: String, default: '' },   // used for media generation
  profileImage: { type: String, default: '' },
  isActive:     { type: Boolean, default: true },
  // Automation fields
  avgDispatchDays:  { type: Number, default: 3 }, // how many days to dispatch
  lastContactedAt:  { type: Date },
  onboardedVia:     { type: String, enum: ['admin','whatsapp','form'], default: 'admin' },
  // Products linked to this weaver
  products:     [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }],
  notes:        { type: String, default: '' },
  createdAt:    { type: Date, default: Date.now },
  updatedAt:    { type: Date, default: Date.now },
});

weaverSchema.index({ isActive: 1 });
weaverSchema.index({ state: 1 });
module.exports = mongoose.model('Weaver', weaverSchema);
