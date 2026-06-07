// server/models/AgentSignal.js
// GROUP 8 — RL training signals from real agent interactions.
// Rules: M-1 (permanent log), S-4 (no PII — context is anonymised)
const mongoose = require('mongoose');

const agentSignalSchema = new mongoose.Schema({
  agentId:        { type: String, required: true },
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'AgentMemory' },
  signalType:     { type: String, enum: ['positive', 'negative', 'neutral'], required: true },
  context:        { type: String, default: '' },  // anonymised conversation snippet
  timestamp:      { type: Date, default: Date.now },
});

agentSignalSchema.index({ agentId: 1, timestamp: -1 });
agentSignalSchema.index({ signalType: 1 });
agentSignalSchema.index({ timestamp: -1 });
module.exports = mongoose.model('AgentSignal', agentSignalSchema);
