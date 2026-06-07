// server/routes/campaigns.js
// Media campaign management — owner only.
// Rules: C-2 (all posts require owner approval), A-2 (no auto-post)
'use strict';

const router        = require('express').Router();
const MediaCampaign = require('../models/MediaCampaign');
const n8nService    = require('../services/n8nService');
const AgentApproval = require('../models/AgentApproval');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const logger = require('../utils/logger');

router.use(authMiddleware, adminMiddleware);

// ── GET /api/campaigns — all campaigns ───────────────────────────────────────
router.get('/', async (req, res, next) => {
  try {
    const { status, platform, limit = 20, page = 1 } = req.query;
    const query = {};
    if (status)   query.status   = status;
    if (platform) query.platform = platform;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [campaigns, total] = await Promise.all([
      MediaCampaign.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .populate('productId', 'title imageUrl category')
        .populate('weaverId',  'name village')
        .lean(),
      MediaCampaign.countDocuments(query),
    ]);
    res.json({ campaigns, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
});

// ── GET /api/campaigns/pending — approval_pending campaigns ──────────────────
router.get('/pending', async (req, res, next) => {
  try {
    const campaigns = await MediaCampaign.find({ status: 'approval_pending' })
      .sort({ createdAt: -1 })
      .populate('productId', 'title imageUrl category')
      .populate('weaverId',  'name village')
      .lean();
    res.json(campaigns);
  } catch (err) { next(err); }
});

// ── GET /api/campaigns/:id ────────────────────────────────────────────────────
router.get('/:id', async (req, res, next) => {
  try {
    const campaign = await MediaCampaign.findById(req.params.id)
      .populate('productId', 'title imageUrl category price')
      .populate('weaverId',  'name village specialty story')
      .populate('approvedBy', 'name email')
      .lean();
    if (!campaign) return res.status(404).json({ message: 'Campaign not found' });
    res.json(campaign);
  } catch (err) { next(err); }
});

// ── POST /api/campaigns/:id/retry — retry failed posts ───────────────────────
router.post('/:id/retry', async (req, res, next) => {
  try {
    const campaign = await MediaCampaign.findById(req.params.id);
    if (!campaign)               return res.status(404).json({ message: 'Campaign not found' });
    if (campaign.status !== 'post_failed') {
      return res.status(400).json({ message: 'Only post_failed campaigns can be retried' });
    }

    // Reset to approved and re-trigger posting
    await MediaCampaign.findByIdAndUpdate(campaign._id, {
      status: 'posting', updatedAt: new Date(),
    });

    const { platform, videoPath, caption, hashtags } = campaign;
    const videoUrl = videoPath || '';

    let postResult;
    if (platform === 'instagram' || platform === 'all') {
      postResult = await n8nService.postToInstagram(campaign._id, videoUrl, caption, hashtags);
    } else if (platform === 'youtube') {
      postResult = await n8nService.postToYouTube(campaign._id, videoUrl, caption, caption);
    } else {
      postResult = await n8nService.postToFacebook(campaign._id, videoUrl, caption);
    }

    logger.info(`[Campaigns] Retry triggered for ${campaign._id}: ${postResult?.success}`);
    res.json({ retried: true, result: postResult });
  } catch (err) { next(err); }
});

module.exports = router;
