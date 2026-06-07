// server/models/WalletLedger.js
// Automaton wallet — every paise in and out is recorded here.
// Rules: F-1 (₹500 spend cap), F-2 (₹1000 reserve floor), F-6 (profit split)
// Balance stored in PAISE to avoid floating point errors.
// NEVER expose this model via any public API route.
const mongoose = require('mongoose');

const walletLedgerSchema = new mongoose.Schema({
  // Running balance in paise after this transaction
  balancePaise: { type: Number, required: true, default: 0 },

  // Transaction details
  type: {
    type: String,
    enum: ['credit', 'debit'],
    required: true,
  },
  amountPaise: { type: Number, required: true, min: 1 },

  category: {
    type: String,
    enum: [
      'profit_split',       // 70% of net profit credited from order
      'infrastructure',     // paid service spend (GPU, API, etc.)
      'coupon_issuance',    // delay coupon cost
      'month_end_surplus',  // month-end surplus transfer to father
      'manual_credit',      // owner manually adds funds
      'manual_debit',       // owner manually removes funds
      'escrow_release',     // funds released from escrow into wallet
      'owner_payout',       // 30% owner payout deducted
      'father_return',      // father capital repayment deducted
    ],
    required: true,
  },

  description:  { type: String, required: true },    // human-readable reason
  orderId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  approvalId:   { type: mongoose.Schema.Types.ObjectId, ref: 'AgentApproval' },
  referenceId:  { type: String, default: '' },        // external ref (Razorpay payout ID etc.)

  // Who/what triggered this transaction
  triggeredBy:  { type: String, enum: ['automaton', 'owner', 'cron', 'system'], default: 'automaton' },

  // Immutability — log hash chain (S-6)
  prevHash:     { type: String, default: '' },        // SHA-256 of previous ledger entry
  entryHash:    { type: String, default: '' },        // SHA-256 of this entry

  createdAt:    { type: Date, default: Date.now },
});

// Indexes
walletLedgerSchema.index({ createdAt: -1 });
walletLedgerSchema.index({ category: 1 });
walletLedgerSchema.index({ orderId: 1 });

// Never allow updates or deletes — logs are immutable (S-6 / M-1)
walletLedgerSchema.pre('findOneAndUpdate', function () {
  throw new Error('WalletLedger entries are immutable. Create a new entry instead.');
});
walletLedgerSchema.pre('updateOne', function () {
  throw new Error('WalletLedger entries are immutable. Create a new entry instead.');
});

module.exports = mongoose.model('WalletLedger', walletLedgerSchema);
