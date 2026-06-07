// server/middleware/cache.js
// Redis caching middleware with graceful fallback if Redis unavailable.
'use strict';

const logger = require('../utils/logger');

let redisClient = null;
let redisOk     = false;

async function initRedis() {
  if (!process.env.REDIS_URL) return;
  try {
    const { createClient } = require('redis');
    redisClient = createClient({ url: process.env.REDIS_URL });
    redisClient.on('error', err => {
      if (redisOk) logger.warn(`[Cache] Redis error: ${err.message}`);
      redisOk = false;
    });
    await redisClient.connect();
    redisOk = true;
    logger.info('[Cache] Redis connected');
  } catch (err) {
    logger.warn(`[Cache] Redis unavailable — caching disabled: ${err.message}`);
    redisClient = null;
    redisOk     = false;
  }
}

// Call on server start (non-blocking)
initRedis().catch(() => {});

function cache(ttlSeconds = 60) {
  return async (req, res, next) => {
    if (!redisOk || !redisClient) return next();

    const key = `cache:${req.method}:${req.originalUrl}`;
    try {
      const cached = await redisClient.get(key);
      if (cached) {
        res.setHeader('X-Cache', 'HIT');
        return res.json(JSON.parse(cached));
      }

      // Patch res.json to cache the response
      const originalJson = res.json.bind(res);
      res.json = (body) => {
        if (res.statusCode === 200) {
          redisClient.setEx(key, ttlSeconds, JSON.stringify(body)).catch(() => {});
        }
        res.setHeader('X-Cache', 'MISS');
        return originalJson(body);
      };

      next();
    } catch (err) {
      logger.warn(`[Cache] Redis read error: ${err.message}`);
      next();
    }
  };
}

async function invalidate(pattern) {
  if (!redisOk || !redisClient) return;
  try {
    const keys = await redisClient.keys(`cache:*${pattern}*`);
    if (keys.length > 0) await redisClient.del(keys);
  } catch (err) {
    logger.warn(`[Cache] Invalidation error: ${err.message}`);
  }
}

function getRedis() { return redisOk ? redisClient : null; }

module.exports = { cache, invalidate, getRedis };
