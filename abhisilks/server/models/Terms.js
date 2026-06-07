// server/models/Terms.js
const mongoose = require('mongoose');

const termsSchema = new mongoose.Schema({
  content:   { type: String, required: true },
  version:   { type: String, default: '2.0' },
  updatedAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Terms', termsSchema);
