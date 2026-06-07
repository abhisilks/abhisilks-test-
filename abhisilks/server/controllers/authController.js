// server/controllers/authController.js
const bcrypt            = require('bcryptjs');
const { OAuth2Client }  = require('google-auth-library');
const User              = require('../models/User');
const { sendOtpEmail }  = require('../services/emailService');
const otpStore          = require('../utils/otpStore');
const { signToken, userPayload, COOKIE_OPTS } = require('../utils/jwt');
const { IS_DEV, EMAIL_CONFIGURED }            = require('../config/env');
const logger            = require('../utils/logger');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// POST /api/auth/register/request-otp
const requestOtp = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password)
      return res.status(400).json({ message: 'All fields are required' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ message: 'Invalid email address' });
    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });

    const normalEmail = email.toLowerCase().trim();
    const existing    = await User.findOne({ email: normalEmail });

    if (existing?.isVerified)
      return res.status(400).json({ message: 'Email already registered.' });

    const existingOtp = otpStore.get(normalEmail);
    if (existingOtp && existingOtp.expires - Date.now() > 9 * 60 * 1000)
      return res.status(429).json({ message: 'OTP already sent. Wait 60 seconds.' });

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    otpStore.set(normalEmail, {
      otp,
      expires:  Date.now() + 10 * 60 * 1000,
      name:     name.trim(),
      password,
    });

    const emailResult = await sendOtpEmail(normalEmail, name.trim(), otp);

    if (emailResult.sent) return res.json({ message: 'OTP sent to your email' });

    if (IS_DEV) {
      logger.info(`🔑 Dev OTP for ${normalEmail}: ${otp}`);
      return res.json({ message: 'Email unavailable — use OTP below', devOtp: otp });
    }

    return res.status(503).json({ message: 'Email service unavailable.', code: 'EMAIL_UNAVAILABLE' });
  } catch (err) { next(err); }
};

// POST /api/auth/register/verify-otp
const verifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ message: 'Email and OTP required' });

    const normalEmail = email.toLowerCase().trim();
    const entry       = otpStore.get(normalEmail);

    if (!entry) return res.status(400).json({ message: 'No OTP found. Request a new one.' });
    if (Date.now() > entry.expires) {
      otpStore.del(normalEmail);
      return res.status(400).json({ message: 'OTP expired.' });
    }
    if (entry.otp !== otp.trim()) return res.status(400).json({ message: 'Invalid OTP.' });

    otpStore.del(normalEmail);

    let user = await User.findOne({ email: normalEmail });
    if (!user) {
      user = new User({ name: entry.name, email: normalEmail, password: entry.password, isVerified: true });
    } else {
      user.password   = entry.password;
      user.isVerified = true;
    }
    await user.save();

    const token = signToken(user);
    res.cookie('abhisilks_token', token, COOKIE_OPTS);
    return res.status(201).json({ token, user: userPayload(user) });
  } catch (err) { next(err); }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: 'Email and password required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !user.password)
      return res.status(401).json({ message: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

    const token = signToken(user);
    res.cookie('abhisilks_token', token, COOKIE_OPTS);
    return res.json({ token, user: userPayload(user) });
  } catch (err) { next(err); }
};

// POST /api/auth/google
const googleAuth = async (req, res, next) => {
  try {
    if (!process.env.GOOGLE_CLIENT_ID)
      return res.status(503).json({ message: 'Google login not configured on this server.' });

    const { credential } = req.body;
    if (!credential) return res.status(400).json({ message: 'Google credential required' });

    const ticket = await googleClient.verifyIdToken({
      idToken:  credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const { sub: googleId, email, name, picture } = ticket.getPayload();

    let user = await User.findOne({ $or: [{ googleId }, { email }] });
    if (!user) {
      user = new User({ name, email, googleId, avatar: picture, isVerified: true, password: '' });
    } else {
      if (!user.googleId) user.googleId = googleId;
      if (!user.avatar)   user.avatar   = picture;
      user.isVerified = true;
    }
    await user.save();

    const token = signToken(user);
    res.cookie('abhisilks_token', token, COOKIE_OPTS);
    return res.json({ token, user: userPayload(user) });
  } catch (err) {
    logger.error('Google auth failed:', err.message);
    return res.status(500).json({ message: 'Google auth failed' });
  }
};

// POST /api/auth/logout
const logout = (req, res) => {
  res.clearCookie('abhisilks_token');
  res.json({ message: 'Logged out' });
};

// GET /api/auth/me
const getMe = (req, res) => res.json({ user: userPayload(req.user) });

// POST /api/auth/accept-terms
const acceptTerms = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      acceptedTerms: true, termsAcceptedAt: new Date(),
    });
    return res.json({ message: 'Terms accepted', acceptedTerms: true });
  } catch (err) { next(err); }
};

// POST /api/auth/forgot-password
const crypto = require('crypto');
const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    // Always return same message regardless of whether email exists (security)
    const SAFE_RESPONSE = { message: 'If that email exists, a reset link has been sent.' };
    if (!email) return res.json(SAFE_RESPONSE);

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) return res.json(SAFE_RESPONSE);

    const rawToken  = crypto.randomBytes(32).toString('hex');
    const hashedTok = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken  = hashedTok;
    user.resetPasswordExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save({ validateBeforeSave: false });

    const { sendPasswordReset } = require('../services/emailService');
    await sendPasswordReset(user, rawToken).catch(err =>
      logger.error(`[Auth] Password reset email failed: ${err.message}`)
    );

    return res.json(SAFE_RESPONSE);
  } catch (err) { next(err); }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) return res.status(400).json({ message: 'token and newPassword required' });
    if (newPassword.length < 8) return res.status(400).json({ message: 'Password must be at least 8 characters' });

    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user   = await User.findOne({
      resetPasswordToken:  hashed,
      resetPasswordExpiry: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpiry');

    if (!user) return res.status(400).json({ message: 'Token invalid or expired' });

    user.password            = newPassword; // pre-save hook hashes it
    user.resetPasswordToken  = undefined;
    user.resetPasswordExpiry = undefined;
    await user.save();

    logger.info(`[Auth] Password reset for ${user.email}`);
    return res.json({ success: true });
  } catch (err) { next(err); }
};

module.exports = { requestOtp, verifyOtp, login, googleAuth, logout, getMe, acceptTerms, forgotPassword, resetPassword };
