// server/models/CreditBalance.js
// GPU/TPU/Oracle credit tracking — polled every 30 minutes.
// Rules: F-4 (credit exhaustion protocol), F-5 (free tier priority), IN-4/IN-5
const mongoose = require('mongoose');

const creditBalanceSchema = new mongoose.Schema({
  service: {
    type: String,
    enum: [
      'oracle_free',        // Always free — alert if billed
      'render',             // Backend hosting
      'mongodb_atlas',      // Database
      'cloudinary',         // Image/video storage
      'razorpay_wallet',    // Payment wallet balance
      'meta_whatsapp',      // WhatsApp API
      'google_tpu',         // Google TPU credits
      'aws_gpu',            // AWS GPU instance credits
      'vast_ai',            // Vast.AI GPU rental credits
      'runpod',             // RunPod GPU credits
      'ollama_local',       // Local — no billing (always free)
    ],
    required: true,
    unique: true,
  },

  // Current balance (in service-specific units: paise for INR, credits for cloud)
  balance:      { type: Number, default: 0 },
  unit:         { type: String, default: 'credits' },  // 'paise', 'credits', 'GB', 'hours'

  // Thresholds for alerts (IN-4)
  warnThreshold:   { type: Number, default: 20 },   // % remaining → alert owner
  criticalThreshold: { type: Number, default: 10 }, // % remaining → alert + prepare shutdown
  maxBalance:      { type: Number, default: 100 },  // full balance for % calculation

  // Status
  status: {
    type: String,
    enum: ['healthy', 'warning', 'critical', 'exhausted', 'free_tier', 'unknown'],
    default: 'unknown',
  },

  isFree:       { type: Boolean, default: false },   // true = never gets billed
  isActive:     { type: Boolean, default: true },

  // Alert history
  lastAlertAt:  { type: Date },
  alertSentFor: { type: String, default: '' },       // 'warning' or 'critical'

  // Last check
  lastCheckedAt: { type: Date, default: Date.now },
  checkError:    { type: String, default: '' },      // if balance check failed

  // How to fetch balance (checked by creditMonitorService)
  fetchMethod:  { type: String, default: 'manual' }, // 'api', 'manual', 'scrape'
  fetchUrl:     { type: String, default: '' },

  notes:        { type: String, default: '' },
  updatedAt:    { type: Date, default: Date.now },
});

creditBalanceSchema.index({ status: 1 });
creditBalanceSchema.index({ service: 1 });

module.exports = mongoose.model('CreditBalance', creditBalanceSchema);
