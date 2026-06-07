// server/routes/productStats.js — product view count (Redis-backed, falls back to 0)
'use strict';
const router = require('express').Router();
const { getRedis } = require('../middleware/cache');

// GET /api/v1/products/:id/view-count
router.get('/products/:id/view-count', async (req, res) => {
  const { id } = req.params;
  const redis = getRedis ? getRedis() : null;

  if (redis) {
    try {
      const today  = new Date().toISOString().slice(0, 10);
      const keyDay = `views:day:${id}:${today}`;
      const keyWk  = `views:week:${id}`;

      await Promise.all([
        redis.incr(keyDay).catch(() => {}),
        redis.incr(keyWk).catch(() => {}),
        redis.expire(keyDay, 86400).catch(() => {}),
        redis.expire(keyWk, 7 * 86400).catch(() => {}),
      ]);

      const [vd, vw] = await Promise.all([
        redis.get(keyDay).catch(() => '0'),
        redis.get(keyWk).catch(() => '0'),
      ]);

      return res.json({ viewsToday: parseInt(vd) || 0, viewsThisWeek: parseInt(vw) || 0 });
    } catch {
      return res.json({ viewsToday: 0, viewsThisWeek: 0 });
    }
  }

  res.json({ viewsToday: 0, viewsThisWeek: 0 });
});

module.exports = router;
