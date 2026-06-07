// server/services/loyaltyService.js
// Section B — Loyalty points. Feature-flagged: ENABLE_LOYALTY=true required.
// Rules: abhisilks-rules.txt, M-1 (all transactions logged permanently)
'use strict';

const LoyaltyAccount     = require('../models/LoyaltyAccount');
const LoyaltyTransaction = require('../models/LoyaltyTransaction');
const logger = require('../utils/logger');

const ENABLED       = () => process.env.ENABLE_LOYALTY === 'true';
const POINTS_PER_RS = 10;   // 10 points per ₹100
const REDEEM_RATE   = 100;  // 100 points = ₹1 → 1000 pts = ₹10 → corrected: 1000 pts = ₹100
const TIERS = [
  { name: 'bronze',   min: 0     },
  { name: 'silver',   min: 1000  },
  { name: 'gold',     min: 5000  },
  { name: 'platinum', min: 15000 },
];

function _tier(lifetimePoints) {
  for (let i = TIERS.length - 1; i >= 0; i--) {
    if (lifetimePoints >= TIERS[i].min) return TIERS[i].name;
  }
  return 'bronze';
}

async function _getOrCreate(userId) {
  let account = await LoyaltyAccount.findOne({ userId });
  if (!account) {
    account = await LoyaltyAccount.create({ userId, balance: 0, lifetimeEarned: 0, tier: 'bronze' });
  }
  return account;
}

async function awardPoints(userId, orderId, amountInRs) {
  if (!ENABLED()) return null;
  const pts = Math.floor(amountInRs / 100) * POINTS_PER_RS;
  if (pts <= 0) return null;

  const account = await _getOrCreate(userId);
  account.balance       += pts;
  account.lifetimeEarned+= pts;
  account.tier           = _tier(account.lifetimeEarned);
  await account.save();

  await LoyaltyTransaction.create({
    userId, orderId, type: 'earn', points: pts,
    description: `Earned for order ₹${amountInRs}`, balance: account.balance,
  });

  logger.info(`[Loyalty] +${pts} pts for user ${userId} (order ${orderId})`);
  return { points: pts, newBalance: account.balance, tier: account.tier };
}

async function redeemPoints(userId, points) {
  if (!ENABLED()) return null;
  const account = await _getOrCreate(userId);
  if (account.balance < points) throw new Error('Insufficient points');
  if (points < 1000)            throw new Error('Minimum redemption is 1000 points');

  const discount = Math.floor(points / 1000) * 100; // 1000 pts = ₹100
  account.balance   -= points;
  account.lifetimeRedeemed = (account.lifetimeRedeemed || 0) + points;
  await account.save();

  await LoyaltyTransaction.create({
    userId, type: 'redeem', points: -points,
    description: `Redeemed for ₹${discount} discount`, balance: account.balance,
  });

  logger.info(`[Loyalty] -${points} pts for user ${userId} → ₹${discount} discount`);
  return { discount, newBalance: account.balance };
}

async function checkTierUpgrade(userId) {
  const account = await LoyaltyAccount.findOne({ userId });
  if (!account) return null;
  const newTier = _tier(account.lifetimeEarned);
  if (newTier !== account.tier) {
    account.tier = newTier;
    await account.save();
    logger.info(`[Loyalty] User ${userId} upgraded to ${newTier}`);
    return { upgraded: true, tier: newTier };
  }
  return { upgraded: false, tier: account.tier };
}

async function getBalance(userId) {
  const account = await LoyaltyAccount.findOne({ userId }).lean();
  if (!account) return { balance: 0, tier: 'bronze', lifetimeEarned: 0 };
  return { balance: account.balance, tier: account.tier, lifetimeEarned: account.lifetimeEarned };
}

module.exports = { awardPoints, redeemPoints, checkTierUpgrade, getBalance };
