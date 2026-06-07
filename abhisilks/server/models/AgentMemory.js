// server/models/AgentMemory.js
// Every customer conversation turn stored for agent recall.
// Rules: M-3 (memory permanent, never wiped), S-4 (customer PII encrypted at rest)
// The agent reads the last N turns before composing a reply.
const mongoose = require('mongoose');

const agentMemorySchema = new mongoose.Schema({
  // Customer identification (use hashed phone/email to avoid PII in indexes)
  customerId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  customerPhone:  { type: String, default: '' },  // normalized E.164, stored for lookup

  // Channel this message came from
  channel: {
    type: String,
    enum: ['whatsapp', 'instagram', 'facebook', 'voice', 'web', 'internal'],
    required: true,
  },

  // Message direction
  role: {
    type: String,
    enum: ['customer', 'agent', 'owner_override'],
    required: true,
  },

  // Message content
  message:      { type: String, required: true },
  language:     { type: String, enum: ['en', 'hi', 'te', 'unknown'], default: 'en' },

  // Agent analysis (stored with agent replies)
  intent:       { type: String, default: '' },        // e.g. 'order_status', 'complaint', 'product_query'
  sentiment:    { type: String, enum: ['positive', 'neutral', 'negative', 'abusive', ''], default: '' },
  entities:     { type: mongoose.Schema.Types.Mixed, default: {} }, // extracted: orderId, productName, etc.

  // Was this turn flagged for anything?
  flagged:      { type: Boolean, default: false },
  flagReason:   { type: String, default: '' },

  // Was this turn handled by owner override (human took over)?
  humanHandled: { type: Boolean, default: false },

  // Related order/product if detected
  relatedOrderId:   { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  relatedProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },

  // Meta WhatsApp/Instagram message ID for deduplication
  externalMessageId: { type: String, default: '' },

  // Permanent — never deleted (M-3)
  archived:     { type: Boolean, default: false },   // archived by owner only, still retrievable
  archivedAt:   { type: Date },

  createdAt:    { type: Date, default: Date.now },
});

agentMemorySchema.index({ customerId: 1, createdAt: -1 });
agentMemorySchema.index({ customerPhone: 1, createdAt: -1 });
agentMemorySchema.index({ channel: 1 });
agentMemorySchema.index({ flagged: 1 });
agentMemorySchema.index({ externalMessageId: 1 }, { sparse: true });

// Block deletes — memory is permanent (M-1, M-3)
agentMemorySchema.pre('deleteOne', function () {
  throw new Error('AgentMemory entries are permanent. Use archived=true to hide.');
});
agentMemorySchema.pre('deleteMany', function () {
  throw new Error('AgentMemory entries are permanent. Use archived=true to hide.');
});
agentMemorySchema.pre('findOneAndDelete', function () {
  throw new Error('AgentMemory entries are permanent. Use archived=true to hide.');
});

module.exports = mongoose.model('AgentMemory', agentMemorySchema);
