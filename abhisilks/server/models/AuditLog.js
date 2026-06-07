// server/models/AuditLog.js — immutable audit trail
'use strict';
const mongoose = require('mongoose');

const auditLogSchema = new mongoose.Schema({
  action:             { type: String, required: true },
  actorId:            { type: mongoose.Schema.Types.ObjectId },
  actorRole:          { type: String, enum: ['owner', 'father', 'mother', 'customer', 'agent', 'system'] },
  actorName:          { type: String },
  targetType:         { type: String, enum: ['order', 'product', 'return', 'approval', 'agent', 'system', 'auth', 'financial', 'admin'] },
  targetId:           { type: mongoose.Schema.Types.ObjectId },
  targetDescription:  { type: String },
  changes:            { type: mongoose.Schema.Types.Mixed },
  ipAddress:          { type: String },
  userAgent:          { type: String },
  result:             { type: String, enum: ['success', 'failure'], default: 'success' },
  reason:             { type: String },
  timestamp:          { type: Date, default: Date.now, immutable: true },
}, {
  timestamps: false,
});

// Prevent any updates — audit records are write-once
auditLogSchema.pre('save', function(next) {
  if (!this.isNew) return next(new Error('AuditLog records are immutable'));
  next();
});

auditLogSchema.index({ timestamp: -1 });
auditLogSchema.index({ actorId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, timestamp: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
