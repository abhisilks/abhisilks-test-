// server/models/KnowledgeEntry.js
// Onyx knowledge base — Q&A entries the agent uses to answer customer queries.
// Synced from repos/onyx/ via knowledgeService.
const mongoose = require('mongoose');

const knowledgeEntrySchema = new mongoose.Schema({
  // Category for filtering
  category: {
    type: String,
    enum: [
      'product_info',       // saree details, fabric, care
      'shipping_policy',    // delivery timelines, courier info
      'return_policy',      // return rules, unboxing video requirement
      'payment_info',       // Razorpay, UPI, card details
      'size_guide',         // measurement guide
      'care_instructions',  // washing, storing silk sarees
      'weaver_stories',     // weaver background info
      'faq',                // general questions
      'business_info',      // contact, location, hours
      'promotion',          // offers and coupons
    ],
    required: true,
  },

  question:     { type: String, required: true },
  answer:       { type: String, required: true },

  // Language variants
  questionHi:   { type: String, default: '' },  // Hindi
  answerHi:     { type: String, default: '' },
  questionTe:   { type: String, default: '' },  // Telugu
  answerTe:     { type: String, default: '' },

  // Relevance
  keywords:     [{ type: String }],    // for fuzzy search
  productId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  weaverId:     { type: mongoose.Schema.Types.ObjectId, ref: 'Weaver' },

  // Usage tracking
  usageCount:   { type: Number, default: 0 },
  lastUsedAt:   { type: Date },
  helpfulVotes: { type: Number, default: 0 },

  // Quality
  isVerified:   { type: Boolean, default: false },
  verifiedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Onyx sync
  onyxId:       { type: String, default: '' },  // external ID from onyx repo
  onyxSyncedAt: { type: Date },

  isActive:     { type: Boolean, default: true },
  createdAt:    { type: Date, default: Date.now },
  updatedAt:    { type: Date, default: Date.now },
});

knowledgeEntrySchema.index({ category: 1 });
knowledgeEntrySchema.index({ isActive: 1 });
knowledgeEntrySchema.index({ question: 'text', answer: 'text', keywords: 'text' });
knowledgeEntrySchema.index({ usageCount: -1 });

module.exports = mongoose.model('KnowledgeEntry', knowledgeEntrySchema);
