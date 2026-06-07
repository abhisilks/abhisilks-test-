// server/middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');

const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60 * 1000; // 1 min window

// Role-aware key generator — different buckets per role
function keyGenerator(req) {
  const role = req.user?.adminRole || req.user?.role || 'guest';
  return `${role}:${req.ip}`;
}

// Role-based limits (per minute)
// guest: 30/min, customer: 100/min, owner/automaton: unlimited
const apiLimiter = rateLimit({
  windowMs,
  max: (req) => {
    const role = req.user?.adminRole || req.user?.role || 'guest';
    if (role === 'owner' || role === 'automaton') return 0; // 0 = unlimited
    if (role === 'customer') return 100;
    return 30; // guest
  },
  keyGenerator,
  skip: (req) => {
    const role = req.user?.adminRole || req.user?.role;
    return role === 'owner' || role === 'automaton';
  },
  message: { message: 'Too many requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

// Strict limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:     parseInt(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  message: { message: 'Too many auth attempts, please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

// Upload limiter (more lenient)
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max:     20,
  message: { message: 'Too many upload requests, please try again later.' },
  standardHeaders: true,
  legacyHeaders:   false,
});

module.exports = { apiLimiter, authLimiter, uploadLimiter };
