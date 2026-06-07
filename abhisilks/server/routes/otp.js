// server/routes/otp.js — Phone OTP for customer verification
'use strict';
const router     = require('express').Router();
const rateLimit  = require('express-rate-limit');
const otpService = require('../services/otpService');

const otpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3,
  keyGenerator: (req) => req.body?.phone || req.ip,
  message: { message: 'Too many OTP requests. Try again in 1 hour.' },
});

// POST /api/v1/otp/send
router.post('/send', otpLimiter, async (req, res, next) => {
  try {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ message: 'phone required' });
    const result = await otpService.generateOTP(phone);
    return res.json(result);
  } catch (err) { next(err); }
});

// POST /api/v1/otp/verify
router.post('/verify', async (req, res, next) => {
  try {
    const { phone, otp } = req.body;
    if (!phone || !otp) return res.status(400).json({ message: 'phone and otp required' });
    const result = otpService.verifyOTP(phone, String(otp));
    return res.json(result);
  } catch (err) { next(err); }
});

module.exports = router;
