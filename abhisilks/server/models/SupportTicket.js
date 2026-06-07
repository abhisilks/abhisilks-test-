// server/models/SupportTicket.js — Section B17
// AI handles tier 1, owner handles tier 2. Auto-escalate after 24h.
const mongoose = require('mongoose');

const supportTicketSchema = new mongoose.Schema({
  ticketId:   { type: String, unique: true },  // TICK-001 format
  userId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  orderId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  category:   { type: String, enum: ['order', 'payment', 'return', 'product', 'delivery', 'other'], default: 'other' },
  subject:    { type: String, required: true },
  messages:   [{
    sender:      { type: String, enum: ['customer', 'agent', 'owner'], required: true },
    message:     { type: String, required: true },
    attachments: [{ type: String }],
    timestamp:   { type: Date, default: Date.now },
  }],
  status:     { type: String, enum: ['open', 'in_progress', 'resolved', 'closed', 'escalated'], default: 'open' },
  assignedTo: { type: String, enum: ['ai', 'owner'], default: 'ai' },
  priority:   { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  resolvedAt: { type: Date },
  createdAt:  { type: Date, default: Date.now },
  updatedAt:  { type: Date, default: Date.now },
});

supportTicketSchema.pre('save', function (next) {
  if (!this.ticketId) {
    const num = Math.floor(Math.random() * 9000) + 1000;
    this.ticketId = `TICK-${num}`;
  }
  next();
});

supportTicketSchema.index({ userId: 1 });
supportTicketSchema.index({ status: 1 });
supportTicketSchema.index({ createdAt: -1 });
module.exports = mongoose.model('SupportTicket', supportTicketSchema);
