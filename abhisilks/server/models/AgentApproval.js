// server/models/AgentApproval.js
// Every action requiring owner HITL approval is queued here.
// Rules: A-2 (always requires approval list), C-3 (3h/6h/9h re-alert + cancel)
const mongoose = require('mongoose');

const agentApprovalSchema = new mongoose.Schema({
  // What type of approval is this?
  type: {
    type: String,
    enum: [
      'media_post',         // social media content (reel, post, story)
      'spend_above_limit',  // any spend > ₹500
      'return_decision',    // return approval/rejection (always owner — B-1)
      'refund_above_5000',  // refunds > ₹5000
      'new_agent_skill',    // activating a new agent capability
      'model_deployment',   // NeMo/agent-lightning deployment
      'coupon_above_limit', // coupons > ₹500
      'whatsapp_broadcast', // bulk message to customer list
      'infrastructure',     // scaling or new service activation
      'churn_campaign',     // retention campaign for at-risk customers
      'price_change',       // product price change above threshold
      'custom',             // anything else caught by A-3/A-4
    ],
    required: true,
  },

  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected', 'cancelled', 'expired'],
    default: 'pending',
  },

  // Human-readable title and description for the owner dashboard
  title:       { type: String, required: true },
  description: { type: String, required: true },

  // The payload the system will execute on approval (stored as JSON)
  payload:     { type: mongoose.Schema.Types.Mixed, default: {} },

  // Related entities
  orderId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  returnId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Return' },
  campaignId:   { type: mongoose.Schema.Types.ObjectId, ref: 'MediaCampaign' },
  productId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },

  // Financial context (if spend-related)
  amountPaise:  { type: Number, default: 0 },

  // Alert schedule (C-3)
  alertSentAt:  [{ type: Date }],               // timestamps of every alert sent
  nextAlertAt:  { type: Date },                 // when to send next re-alert
  cancelAt:     { type: Date },                 // auto-cancel at 9 hours

  // Owner decision
  decidedAt:    { type: Date },
  decidedBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  ownerNotes:   { type: String, default: '' },

  // What triggered this approval request
  triggeredBy:  { type: String, default: 'automaton' },

  createdAt:    { type: Date, default: Date.now },
  updatedAt:    { type: Date, default: Date.now },
});

agentApprovalSchema.index({ status: 1 });
agentApprovalSchema.index({ type: 1 });
agentApprovalSchema.index({ nextAlertAt: 1 });
agentApprovalSchema.index({ cancelAt: 1 });
agentApprovalSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AgentApproval', agentApprovalSchema);
