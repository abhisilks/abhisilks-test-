// server/models/Experiment.js — Section E6
const mongoose = require('mongoose');

const experimentSchema = new mongoose.Schema({
  name:      { type: String, required: true, unique: true },
  variants:  [{ name: { type: String }, weight: { type: Number, default: 50 } }],
  isActive:  { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

experimentSchema.index({ name: 1, isActive: 1 });
module.exports = mongoose.model('Experiment', experimentSchema);
