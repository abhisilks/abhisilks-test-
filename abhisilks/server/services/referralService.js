// server/services/referralService.js
// Section B — Referral system. Feature-flagged: ENABLE_REFERRAL=true required.
'use strict';

const Referral = require('../models/Referral');
const User     = require('../models/User');
const logger   = require('../utils/logger');

const ENABLED       = () => process.env.ENABLE_REFERRAL === 'true';
const BASE_URL      = process.env.FRONTEND_URL || 'https://abhisilks.com';
const REWARD_RS     = 200; // ₹200 coupon for both

function generateCode(userId) {
  // Deterministic short code from userId
  const hex = userId.toString().slice(-6).toUpperCase();
  return `AS${hex}`;
}

async function getReferralLink(userId) {
  const code = generateCode(userId);
  return { code, link: `${BASE_URL}/ref/${code}` };
}

async function processReferral(code, newUserId) {
  if (!ENABLED()) return null;

  // Find referrer by matching code
  const allUsers = await User.find({}, '_id').lean();
  const referrerId = allUsers.find(u => generateCode(u._id) === code)?._id;

  if (!referrerId) return null;
  if (referrerId.toString() === newUserId.toString()) return null;

  // Check for duplicate
  const exists = await Referral.findOne({ referredId: newUserId });
  if (exists) return null;

  const referral = await Referral.create({
    referrerId,
    referredId: newUserId,
    code,
    status: 'pending',
  });

  logger.info(`[Referral] New referral: ${referrerId} → ${newUserId}`);
  return referral;
}

async function giveReward(referralId) {
  if (!ENABLED()) return null;
  const referral = await Referral.findById(referralId);
  if (!referral || referral.status !== 'pending') return null;

  referral.status    = 'rewarded';
  referral.rewardedAt= new Date();
  await referral.save();

  logger.info(`[Referral] Reward given for referral ${referralId}`);
  return { referrerId: referral.referrerId, referredId: referral.referredId, rewardRs: REWARD_RS };
}

module.exports = { generateCode, getReferralLink, processReferral, giveReward };
