// server/models/Referral.js — Section B2
const mongoose = require('mongoose');

const referralSchema = new mongoose.Schema({
  referrerId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  referralCode:   { type: String, required: true, unique: true, uppercase: true },
  referredUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status:         { type: String, enum: ['pending', 'completed', 'expired'], default: 'pending' },
  rewardGiven:    { type: Boolean, default: false },
  createdAt:      { type: Date, default: Date.now },
});

referralSchema.index({ referralCode: 1 });
referralSchema.index({ referrerId: 1 });
module.exports = mongoose.model('Referral', referralSchema);
