// server/routes/weaverStories.js
'use strict';
const router = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const weaverStoryService = require('../services/weaverStoryService');
const Weaver = require('../models/Weaver');
const logger = require('../utils/logger');

// POST /api/v1/weavers/:id/generate-story
router.post('/:id/generate-story', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const weaver = await Weaver.findById(req.params.id).lean();
    if (!weaver) return res.status(404).json({ message: 'Weaver not found' });

    // Fire and forget
    weaverStoryService.generateWeaverStoryReel({
      weaverId:  req.params.id,
      productId: req.body.productId || null,
    }).catch(err => logger.error(`[WeaverStory] Background job error: ${err.message}`));

    res.json({ jobStarted: true, weaverName: weaver.name });
  } catch (err) { next(err); }
});

// GET /api/v1/weavers/:id/story-status
router.get('/:id/story-status', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const weaver = await Weaver.findById(req.params.id).lean();
    if (!weaver) return res.status(404).json({ message: 'Weaver not found' });

    const AgentApproval = require('../models/AgentApproval');
    const approval = await AgentApproval.findOne({
      'data.weaverId': req.params.id,
      type: 'weaver_story',
    }).sort({ createdAt: -1 }).lean();

    res.json({
      hasScript:      !!(weaver.storyScript),
      hasReel:        !!(weaver.storyReelUrl),
      approvalStatus: approval?.status || 'none',
    });
  } catch (err) { next(err); }
});

module.exports = router;
