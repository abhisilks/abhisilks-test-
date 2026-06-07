// server/models/User.js
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name:            { type: String, required: true, trim: true },
  email:           { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:        { type: String, default: '', select: false },
  role:            { type: String, enum: ['customer', 'admin'], default: 'customer' },
  // Phase 3: fine-grained admin role — owner sees 30% split, parents never do (F-9)
  adminRole:       { type: String, enum: ['owner', 'father', 'mother', 'customer'], default: 'customer' },
  fcmToken:        { type: String, default: '' },   // push notification token
  googleId:        { type: String, default: '' },
  avatar:          { type: String, default: '' },
  phone:           { type: String, default: '' },
  address:         { type: String, default: '' },
  city:            { type: String, default: '' },
  state:           { type: String, default: '' },
  pincode:         { type: String, default: '' },
  isVerified:         { type: Boolean, default: false },
  acceptedTerms:      { type: Boolean, default: false },
  termsAcceptedAt:    { type: Date },
  // Password reset
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpiry:{ type: Date,   select: false },
  createdAt:          { type: Date, default: Date.now },
});

// Hash password before save
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ googleId: 1 });
userSchema.index({ role: 1 });
userSchema.index({ adminRole: 1 });

module.exports = mongoose.model('User', userSchema);
