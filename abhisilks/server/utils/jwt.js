// server/utils/jwt.js
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;

const COOKIE_OPTS = {
  httpOnly: true,
  secure:   true,
  sameSite: 'none',
  maxAge:   7 * 24 * 60 * 60 * 1000, // 7 days
};

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role, adminRole: user.adminRole || 'customer' }, JWT_SECRET, { expiresIn: '7d' });

const verifyToken = (token) => jwt.verify(token, JWT_SECRET);

const userPayload = (user) => ({
  id:            user._id,
  name:          user.name,
  email:         user.email,
  role:          user.role,
  adminRole:     user.adminRole || 'customer',
  avatar:        user.avatar,
  isVerified:    user.isVerified,
  phone:         user.phone,
  acceptedTerms: user.acceptedTerms,
});

module.exports = { signToken, verifyToken, userPayload, COOKIE_OPTS };
