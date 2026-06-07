// server/routes/auth.js
const router     = require('express').Router();
const ctrl       = require('../controllers/authController');
const { authMiddleware }   = require('../middleware/auth');
const { authLimiter }      = require('../middleware/rateLimiter');

router.post('/register/request-otp', authLimiter, ctrl.requestOtp);
router.post('/register/verify-otp',  authLimiter, ctrl.verifyOtp);
router.post('/login',                authLimiter, ctrl.login);
router.post('/google',               authLimiter, ctrl.googleAuth);
router.post('/logout',               ctrl.logout);
router.get( '/me',                   authMiddleware, ctrl.getMe);
router.post('/accept-terms',         authMiddleware, ctrl.acceptTerms);
router.post('/forgot-password',      authLimiter, ctrl.forgotPassword);
router.post('/reset-password',       authLimiter, ctrl.resetPassword);

// Phase 3: admin panel login — returns JWT with adminRole + redirect hint
router.post('/admin-login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    const User    = require('../models/User');
    const bcrypt  = require('bcryptjs');
    const { signToken, userPayload, COOKIE_OPTS } = require('../utils/jwt');

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.password) return res.status(401).json({ message: 'Invalid credentials' });
    if (user.role !== 'admin')   return res.status(403).json({ message: 'Admin access required' });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ message: 'Invalid credentials' });

    const token    = signToken(user);
    const redirect = user.adminRole === 'owner' ? '/owner/dashboard' : '/admin';

    res.cookie('abhisilks_token', token, COOKIE_OPTS);
    return res.json({ user: userPayload(user), token, redirect });
  } catch (err) { next(err); }
});

module.exports = router;
