// server/config/cors.js
const { ALLOWED_ORIGINS } = require('./env');
const logger = require('../utils/logger');

const CORS_OPTIONS = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    if (/^https:\/\/abhisilks(-[a-z0-9]+)*\.vercel\.app$/.test(origin)) return callback(null, true);
    if (/^http:\/\/localhost:\d+$/.test(origin)) return callback(null, true);
    logger.warn(`❌ CORS blocked: ${origin} | Allowed: ${ALLOWED_ORIGINS.join(', ')}`);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
};

module.exports = CORS_OPTIONS;
