// server/middleware/auth.js
// Phase 3: full role hierarchy.
// adminRole: owner > father/mother (parents) > customer
// Owner sees 30% split. Parents NEVER see owner's 30% (F-9, P-4).
'use strict';

const User            = require('../models/User');
const { verifyToken } = require('../utils/jwt');

// ── Base: verify JWT, attach req.user ────────────────────────────────────────
const authMiddleware = async (req, res, next) => {
  try {
    const token =
      req.cookies?.abhisilks_token ||
      req.headers.authorization?.split(' ')[1];

    if (!token) return res.status(401).json({ message: 'No token provided' });

    const decoded = verifyToken(token);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ message: 'User not found' });

    next();
  } catch {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// ── Existing: role === 'admin' (keeps all existing routes working) ────────────
const adminMiddleware = (req, res, next) => {
  if (req.user?.role !== 'admin')
    return res.status(403).json({ message: 'Admin access required' });
  next();
};

// ── Phase 3: owner only — full access including 30% financials ───────────────
const requireOwner = (req, res, next) => {
  if (req.user?.adminRole !== 'owner')
    return res.status(403).json({ message: 'Owner access required' });
  next();
};

// ── Phase 3: parent (father OR mother) — never sees owner's 30% ─────────────
const requireParent = (req, res, next) => {
  const role = req.user?.adminRole;
  if (role !== 'father' && role !== 'mother')
    return res.status(403).json({ message: 'Parent access required' });
  next();
};

// ── Phase 3: any family member (owner + parents) ────────────────────────────
const requireFamily = (req, res, next) => {
  const role = req.user?.adminRole;
  if (!['owner', 'father', 'mother'].includes(role))
    return res.status(403).json({ message: 'Family access required' });
  next();
};

// ── Generic role check ───────────────────────────────────────────────────────
const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.adminRole))
    return res.status(403).json({ message: `Access requires role: ${roles.join(' or ')}` });
  next();
};

module.exports = { authMiddleware, adminMiddleware, requireOwner, requireParent, requireFamily, requireRole };
