// server/models/SizeProfile.js
// Customer size estimates from photo analysis (miniCPM-V + ultralytics).
const mongoose = require('mongoose');

const sizeProfileSchema = new mongoose.Schema({
  userId:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },

  // Estimated measurements (in cm)
  heightCm:     { type: Number, default: 0 },
  weightKg:     { type: Number, default: 0 },
  bustCm:       { type: Number, default: 0 },
  waistCm:      { type: Number, default: 0 },
  hipCm:        { type: Number, default: 0 },

  // Recommended saree blouse size
  blouseSize:   { type: String, enum: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', ''], default: '' },

  // Saree length recommendation
  sareeLength:  { type: String, enum: ['standard_5.5m', 'tall_6m', 'petite_5m', ''], default: '' },

  // Confidence score (0-100, from miniCPM-V analysis)
  confidence:   { type: Number, default: 0, min: 0, max: 100 },

  // Source photo (path or Cloudinary URL)
  photoUrl:     { type: String, default: '' },

  // Raw model output
  rawAnalysis:  { type: mongoose.Schema.Types.Mixed, default: {} },

  // Customer can also self-report measurements
  isSelfReported: { type: Boolean, default: false },

  notes:        { type: String, default: '' },
  createdAt:    { type: Date, default: Date.now },
  updatedAt:    { type: Date, default: Date.now },
});

sizeProfileSchema.index({ userId: 1 });

module.exports = mongoose.model('SizeProfile', sizeProfileSchema);
