// server/services/walletService.js
// All wallet operations — enforces F-1 (₹500 cap), F-2 (₹1000 floor), F-6 (profit split).
// Balance stored in PAISE. Never call this directly from routes — use automatonController.
const crypto = require('crypto');
const WalletLedger = require('../models/WalletLedger');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');

const SPEND_CAP_PAISE    = 50_000;   // ₹500  — F-1
const RESERVE_FLOOR_PAISE = 100_000; // ₹1000 — F-2
const RESERVE_WARN_PAISE  = 120_000; // ₹1200 — warn threshold

// ── Hash chain for immutability (S-6) ────────────────────────────────────────
async function getLastEntryHash() {
  const last = await WalletLedger.findOne().sort({ createdAt: -1 }).lean();
  return last?.entryHash || '0000000000000000';
}

function hashEntry(entry, prevHash) {
  const data = `${prevHash}|${entry.type}|${entry.amountPaise}|${entry.category}|${entry.createdAt}`;
  return crypto.createHash('sha256').update(data).digest('hex');
}

// ── Get current balance ───────────────────────────────────────────────────────
async function getBalance() {
  const last = await WalletLedger.findOne().sort({ createdAt: -1 }).lean();
  return last?.balancePaise || 0;
}

// ── Credit wallet (e.g. profit split) ────────────────────────────────────────
async function creditWallet({ amountPaise, category, description, orderId, triggeredBy = 'automaton' }) {
  const currentBalance = await getBalance();
  const newBalance     = currentBalance + amountPaise;
  const prevHash       = await getLastEntryHash();

  const entry = {
    type: 'credit',
    amountPaise,
    balancePaise: newBalance,
    category,
    description,
    orderId:     orderId || undefined,
    triggeredBy,
    createdAt:   new Date(),
  };
  entry.prevHash  = prevHash;
  entry.entryHash = hashEntry(entry, prevHash);

  await WalletLedger.create(entry);
  logger.info(`[Wallet] Credit ₹${(amountPaise / 100).toFixed(2)} — ${description}. Balance: ₹${(newBalance / 100).toFixed(2)}`);
  return { success: true, balancePaise: newBalance };
}

// ── Spend from wallet (enforces ₹500 cap + ₹1000 floor) ─────────────────────
async function spendWallet({ amountPaise, category, description, orderId, approvalId, triggeredBy = 'automaton' }) {
  // F-1: Enforce ₹500 spend cap
  if (amountPaise > SPEND_CAP_PAISE) {
    logger.warn(`[Wallet] Spend blocked — ₹${(amountPaise / 100)} exceeds ₹500 cap (F-1)`);
    return { success: false, reason: 'EXCEEDS_SPEND_CAP', capPaise: SPEND_CAP_PAISE };
  }

  const currentBalance = await getBalance();

  // F-2: Enforce ₹1000 reserve floor
  if (currentBalance - amountPaise < RESERVE_FLOOR_PAISE) {
    logger.warn(`[Wallet] Spend blocked — would breach ₹1000 reserve (F-2). Balance: ₹${(currentBalance / 100)}`);
    await sendAdminAlert(`⚠️ *Wallet Reserve Alert*\n\nSpend of ₹${(amountPaise / 100)} blocked — would breach ₹1000 reserve.\nCurrent balance: ₹${(currentBalance / 100).toFixed(2)}`);
    return { success: false, reason: 'RESERVE_FLOOR_BREACH', balancePaise: currentBalance };
  }

  const newBalance = currentBalance - amountPaise;
  const prevHash   = await getLastEntryHash();

  const entry = {
    type: 'debit',
    amountPaise,
    balancePaise: newBalance,
    category,
    description,
    orderId:    orderId    || undefined,
    approvalId: approvalId || undefined,
    triggeredBy,
    createdAt:  new Date(),
  };
  entry.prevHash  = prevHash;
  entry.entryHash = hashEntry(entry, prevHash);

  await WalletLedger.create(entry);
  logger.info(`[Wallet] Spent ₹${(amountPaise / 100).toFixed(2)} — ${description}. Balance: ₹${(newBalance / 100).toFixed(2)}`);

  // Alert at ₹1200 warning threshold
  if (newBalance <= RESERVE_WARN_PAISE && newBalance > RESERVE_FLOOR_PAISE) {
    await sendAdminAlert(`⚠️ *Wallet Low*\n\nWallet approaching reserve limit.\nCurrent balance: ₹${(newBalance / 100).toFixed(2)}\nMinimum required: ₹1,000`);
  }

  return { success: true, balancePaise: newBalance };
}

// ── Profit split (F-6) ────────────────────────────────────────────────────────
// Call after escrow release. Split: father first, then 70% wallet, 30% owner
async function processProfitSplit({ orderId, grossRevenuePaise, fatherInvestmentPaise }) {
  if (grossRevenuePaise <= fatherInvestmentPaise) {
    logger.warn(`[Wallet] No profit for order ${orderId} — revenue ≤ investment`);
    return { success: false, reason: 'NO_PROFIT' };
  }

  const netProfitPaise     = grossRevenuePaise - fatherInvestmentPaise;
  const walletSharePaise   = Math.floor(netProfitPaise * 0.70);
  const ownerPayoutPaise   = netProfitPaise - walletSharePaise;

  // Step 1: Father capital return logged separately by escrowService
  // Step 2: 70% to wallet
  await creditWallet({
    amountPaise: walletSharePaise,
    category:    'profit_split',
    description: `70% profit share from order ${orderId}`,
    orderId,
    triggeredBy: 'automaton',
  });

  // Step 3: 30% owner payout (debit from wallet — tracked for Razorpay payout)
  const prevHash   = await getLastEntryHash();
  const currentBal = await getBalance();
  const entry = {
    type:         'debit',
    amountPaise:  ownerPayoutPaise,
    balancePaise: currentBal - ownerPayoutPaise,
    category:     'owner_payout',
    description:  `30% owner payout from order ${orderId}`,
    orderId,
    triggeredBy:  'automaton',
    createdAt:    new Date(),
  };
  entry.prevHash  = prevHash;
  entry.entryHash = hashEntry(entry, prevHash);
  await WalletLedger.create(entry);

  logger.info(`[Wallet] Profit split — wallet: ₹${(walletSharePaise / 100).toFixed(2)}, owner: ₹${(ownerPayoutPaise / 100).toFixed(2)}`);
  return { success: true, walletSharePaise, ownerPayoutPaise, netProfitPaise };
}

// ── Month-end surplus transfer (F-10) ─────────────────────────────────────────
async function processMonthEndSurplus({ infrastructureCostsPaise }) {
  const currentBalance = await getBalance();
  const surplusPaise   = currentBalance - infrastructureCostsPaise - RESERVE_FLOOR_PAISE;

  if (surplusPaise <= 0) {
    logger.info('[Wallet] Month-end: no surplus to transfer');
    return { success: false, reason: 'NO_SURPLUS', balancePaise: currentBalance };
  }

  // Debit surplus from wallet → returned to father
  const prevHash   = await getLastEntryHash();
  const entry = {
    type:         'debit',
    amountPaise:  surplusPaise,
    balancePaise: currentBalance - surplusPaise,
    category:     'month_end_surplus',
    description:  `Month-end surplus return to father (F-10)`,
    triggeredBy:  'cron',
    createdAt:    new Date(),
  };
  entry.prevHash  = prevHash;
  entry.entryHash = hashEntry(entry, prevHash);
  await WalletLedger.create(entry);

  logger.info(`[Wallet] Month-end surplus ₹${(surplusPaise / 100).toFixed(2)} returned to father`);
  return { success: true, surplusPaise };
}

module.exports = { getBalance, creditWallet, spendWallet, processProfitSplit, processMonthEndSurplus };
