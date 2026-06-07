// server/models/Talent.js
// Virtual ambassador — fully AI-generated face, mom's cloned voice.
// Rules: C-2 (both approvals required), talentApprovalService checks this before any post.
// DUAL CONSENT: mom approves voice use (per content), owner approves visual (per content).
const mongoose = require('mongoose');

const talentSchema = new mongoose.Schema({
  // Singleton — one ambassador identity
  name:           { type: String, default: 'AbhiSilks Ambassador' },
  slug:           { type: String, default: 'main', unique: true },

  // Identity files (stored in server/assets/ambassador/)
  faceEmbeddingPath:  { type: String, default: '' },  // identity.cadam
  voiceModelPath:     { type: String, default: '' },  // voice.vbox
  referenceImagePaths:[{ type: String }],             // 10 generated reference photos

  // Ambassador visual status
  isVisualApproved:     { type: Boolean, default: false },
  visualApprovedAt:     { type: Date },
  visualApprovedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Voice consent status (mom must consent per rules)
  isVoiceConsentGiven:  { type: Boolean, default: false },
  voiceConsentGivenAt:  { type: Date },
  voiceConsentMethod:   { type: String, default: '' },  // 'whatsapp_confirmation', 'in_person', etc.
  voiceConsentNotes:    { type: String, default: '' },

  // Mom's contact for consent requests
  momWhatsappPhone:     { type: String, default: '' },

  // Per-content approval tracking (each reel/post needs fresh approval)
  // Links to AgentApproval documents for individual content pieces
  pendingContentApprovals: [{ type: mongoose.Schema.Types.ObjectId, ref: 'AgentApproval' }],

  // Generation settings
  cadamConfig:    { type: mongoose.Schema.Types.Mixed, default: {} },  // CADAM face params
  voiceboxConfig: { type: mongoose.Schema.Types.Mixed, default: {} },  // Voicebox params

  isActive:     { type: Boolean, default: false },  // only true when both approvals valid
  notes:        { type: String, default: '' },

  createdAt:    { type: Date, default: Date.now },
  updatedAt:    { type: Date, default: Date.now },
});

module.exports = mongoose.model('Talent', talentSchema);
