// server/middleware/adminRateLimit.js — strict rate limit for admin/owner routes
'use strict';
const rateLimit = require('express-rate-limit');
const logger    = require('../utils/logger');

const adminRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many admin requests — try again in 15 minutes.' },
  handler: (req, res, next, options) => {
    logger.warn(`[Security] Admin rate limit hit — IP: ${req.ip}, Path: ${req.path}`);
    res.status(options.statusCode).json(options.message);
  },
});

module.exports = { adminRateLimit };
