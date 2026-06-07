const mongoose = require('mongoose');

const slideSchema = new mongoose.Schema({
  title:       { type: String, required: true },
  titleAccent: { type: String, default: '' },
  subtitle:    { type: String, default: '' },
  badge:       { type: String, default: '' },
  ctaText:     { type: String, default: 'Shop Now' },
  bgColor:     { type: String, default: '#1E2028' },
  // Single media (primary)
  mediaUrl:    { type: String, default: '' },
  imageUrl:    { type: String, default: '' },
  mediaType:   { type: String, enum: ['image', 'video'], default: 'image' },
  // Multiple media support
  mediaUrls:   [{ type: String }],
  // Link
  linkType:    { type: String, enum: ['none','category','product','url'], default: 'none' },
  linkValue:   { type: String, default: '' },
  // Display
  active:      { type: Boolean, default: true },
  order:       { type: Number, default: 0 },
  createdAt:   { type: Date, default: Date.now },
});

module.exports = mongoose.model('Slide', slideSchema);
