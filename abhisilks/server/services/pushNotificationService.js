// server/services/pushNotificationService.js — push notifications via FCM
'use strict';

const logger = require('../utils/logger');

async function isAvailable() {
  return !!(process.env.FIREBASE_SERVER_KEY || process.env.FCM_SERVER_KEY);
}

async function sendPush(tokens, title, body, data = {}) {
  const serverKey = process.env.FIREBASE_SERVER_KEY || process.env.FCM_SERVER_KEY;
  if (!serverKey || !tokens || tokens.length === 0) return false;

  try {
    const https = require('https');
    const payload = JSON.stringify({
      registration_ids: tokens,
      notification: { title, body, sound: 'default' },
      data,
    });

    return new Promise((resolve) => {
      const req = https.request({
        hostname: 'fcm.googleapis.com',
        path:     '/fcm/send',
        method:   'POST',
        headers:  {
          'Content-Type':  'application/json',
          'Authorization': `key=${serverKey}`,
          'Content-Length': Buffer.byteLength(payload),
        },
      }, (res) => {
        res.on('data', () => {});
        res.on('end', () => resolve(res.statusCode === 200));
      });
      req.on('error', () => resolve(false));
      req.write(payload);
      req.end();
    });
  } catch (err) {
    logger.error(`[PushNotif] send error: ${err.message}`);
    return false;
  }
}

async function getOwnerTokens() {
  try {
    const DeviceToken = require('../models/DeviceToken');
    const User        = require('../models/User');
    const owners = await User.find({ adminRole: 'owner' }).select('_id').lean();
    const ownerIds = owners.map(u => u._id);
    const tokens = await DeviceToken.find({ userId: { $in: ownerIds } }).distinct('token');
    return tokens;
  } catch { return []; }
}

async function getFamilyTokens() {
  try {
    const DeviceToken = require('../models/DeviceToken');
    const User        = require('../models/User');
    const family = await User.find({ adminRole: { $in: ['owner','father','mother'] } }).select('_id').lean();
    const familyIds = family.map(u => u._id);
    const tokens = await DeviceToken.find({ userId: { $in: familyIds } }).distinct('token');
    return tokens;
  } catch { return []; }
}

async function sendToOwner(title, body, data = {}) {
  const tokens = await getOwnerTokens();
  if (tokens.length === 0) { logger.debug('[PushNotif] No owner tokens registered'); return false; }
  logger.info(`[PushNotif] Sending to owner (${tokens.length} tokens): ${title}`);
  return sendPush(tokens, title, body, data);
}

async function sendToFamily(title, body, data = {}) {
  const tokens = await getFamilyTokens();
  if (tokens.length === 0) { logger.debug('[PushNotif] No family tokens registered'); return false; }
  logger.info(`[PushNotif] Sending to family (${tokens.length} tokens): ${title}`);
  return sendPush(tokens, title, body, data);
}

module.exports = { isAvailable, sendToOwner, sendToFamily };
