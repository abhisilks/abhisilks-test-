// server/routes/colab.js
// Endpoints for Google Colab GPU worker notebooks to poll and report jobs.
// Auth uses a shared API key header — never JWT (Colab has no user session).
'use strict';
const router           = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const colabQueueService = require('../services/colabQueueService');

function colabAuth(req, res, next) {
  const key = req.headers['x-colab-api-key'];
  if (!key || key !== process.env.COLAB_API_KEY) {
    return res.status(401).json({ error: 'Invalid Colab API key' });
  }
  next();
}

// GET /api/v1/colab/next-job — Colab polls this to get work
router.get('/next-job', colabAuth, async (req, res, next) => {
  try {
    const instanceId = req.headers['x-colab-instance'] || 'unknown';
    const job = await colabQueueService.getNextJob(instanceId);
    res.json({ job: job || null });
  } catch (err) { next(err); }
});

// POST /api/v1/colab/complete-job
router.post('/complete-job', colabAuth, async (req, res, next) => {
  try {
    const { jobId, output } = req.body;
    if (!jobId) return res.status(400).json({ error: 'jobId required' });
    const result = await colabQueueService.completeJob(jobId, output);
    res.json(result);
  } catch (err) { next(err); }
});

// POST /api/v1/colab/fail-job
router.post('/fail-job', colabAuth, async (req, res, next) => {
  try {
    const { jobId, error } = req.body;
    if (!jobId) return res.status(400).json({ error: 'jobId required' });
    await colabQueueService.failJob(jobId, error || 'Unknown error');
    res.json({ success: true });
  } catch (err) { next(err); }
});

// GET /api/v1/colab/queue-status — owner dashboard
router.get('/queue-status', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const status = await colabQueueService.getQueueStatus();
    res.json(status);
  } catch (err) { next(err); }
});

module.exports = router;
