// server/middleware/ownerSession.js — 30-minute session timeout for owner panel
'use strict';
const logger = require('../utils/logger');

const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes

// Map<userId, lastActivityMs>
const activityMap = new Map();

// Clean stale entries every 10 minutes
setInterval(() => {
  const cutoff = Date.now() - SESSION_TTL_MS;
  for (const [uid, ts] of activityMap) {
    if (ts < cutoff) activityMap.delete(uid);
  }
}, 10 * 60 * 1000);

const ownerSession = (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });

  const uid  = req.user._id.toString();
  const last = activityMap.get(uid);

  if (last && (Date.now() - last) > SESSION_TTL_MS) {
    activityMap.delete(uid);
    logger.warn(`[OwnerSession] Session expired for owner ${uid}`);
    return res.status(401).json({ message: 'Session expired — please log in again', reason: 'session_expired' });
  }

  activityMap.set(uid, Date.now());
  next();
};

module.exports = { ownerSession };
