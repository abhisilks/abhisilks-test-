// server/models/FatherCapital.js
// Father's investment tracker per product + cumulative ledger.
// Rules: F-3 (never spend father's capital), F-9 (investment field is CLASSIFIED),
//        F-10 (month-end surplus returned to father), P-3 (absolute prohibition)
//
// SECURITY: investmentPaise field is AES-256 encrypted at application level.
// It MUST NEVER appear in any API response, log, or error message.
// It is ONLY accessible via the owner-authenticated admin endpoint.
const mongoose = require('mongoose');

// ── Per-product investment record ─────────────────────────────────────────────
const fatherCapitalEntrySchema = new mongoose.Schema({
  productId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productTitle: { type: String, required: true },      // denormalized for reports

  // CLASSIFIED — AES-256 encrypted value stored as hex string
  // Never log, never return in API, never include in any agent context
  investmentPaiseEncrypted: { type: String, required: true },

  // How much has been returned so far for this product
  returnedPaise: { type: Number, default: 0 },

  // Units purchased (for per-unit cost calculation)
  unitsPurchased: { type: Number, default: 1 },
  unitsSold:      { type: Number, default: 0 },

  notes:        { type: String, default: '' },
  createdAt:    { type: Date, default: Date.now },
  updatedAt:    { type: Date, default: Date.now },
});

// ── Cumulative summary (single document, upserted) ────────────────────────────
const fatherCapitalSummarySchema = new mongoose.Schema({
  // Singleton document identifier
  singleton:          { type: String, default: 'main', unique: true },

  // Total capital father has invested (encrypted)
  totalInvestedPaiseEncrypted: { type: String, default: '' },

  // Total returned so far (NOT encrypted — running total, safe to show owner)
  totalReturnedPaise: { type: Number, default: 0 },

  // Remaining debt (calculated: totalInvested - totalReturned)
  // Stored so we can show progress without decrypting main figure each time
  remainingDebtPaise: { type: Number, default: 0 },

  // Milestone: once remainingDebt = 0, F-10 monthly surplus rule ends
  debtCleared:        { type: Boolean, default: false },
  debtClearedAt:      { type: Date },

  lastUpdatedAt:      { type: Date, default: Date.now },
});

module.exports = {
  FatherCapitalEntry:   mongoose.model('FatherCapitalEntry', fatherCapitalEntrySchema),
  FatherCapitalSummary: mongoose.model('FatherCapitalSummary', fatherCapitalSummarySchema),
};
