// server/models/ApiKey.js — Section E4
const mongoose = require('mongoose');

const apiKeySchema = new mongoose.Schema({
  key:         { type: String, required: true, unique: true },  // hashed
  name:        { type: String, required: true },
  permissions: [{ type: String }],
  rateLimit:   { type: Number, default: 1000 },
  isActive:    { type: Boolean, default: true },
  lastUsedAt:  { type: Date },
  createdAt:   { type: Date, default: Date.now },
});

apiKeySchema.index({ key: 1 });
module.exports = mongoose.model('ApiKey', apiKeySchema);
