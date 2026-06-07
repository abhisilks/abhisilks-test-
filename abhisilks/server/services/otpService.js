'use strict';
// server/services/otpService.js — in-memory OTP store with TTL
// No extra DB collection needed; OTPs are short-lived (10 min).
const smsService = require('./smsService');
const logger = require('../utils/logger');

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

// Map<phone, { otp, expiresAt }>
const store = new Map();

// Clean expired entries every 15 minutes
setInterval(() => {
  const now = Date.now();
  for (const [phone, entry] of store) {
    if (entry.expiresAt < now) store.delete(phone);
  }
}, 15 * 60 * 1000);

function generateOTP(phone) {
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  store.set(phone, { otp, expiresAt: Date.now() + OTP_TTL_MS });
  logger.info(`[OTP] Generated for ${phone.slice(0, -4)}****`);
  return smsService.sendOTPSMS(phone, otp).then(() => ({ sent: true }));
}

function verifyOTP(phone, otp) {
  const entry = store.get(phone);
  if (!entry) return { verified: false, reason: 'not_found' };
  if (Date.now() > entry.expiresAt) {
    store.delete(phone);
    return { verified: false, reason: 'expired' };
  }
  if (entry.otp !== String(otp)) return { verified: false, reason: 'invalid' };
  store.delete(phone);
  return { verified: true };
}

module.exports = { generateOTP, verifyOTP };
