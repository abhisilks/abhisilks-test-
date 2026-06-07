// server/services/weaverStoryService.js
// Generates weaver story reel from Weaver.story field — queues for owner approval.
const Weaver = require('../models/Weaver');
const { createMarketingCampaign } = require('./marketingAgentService');
const logger = require('../utils/logger');

async function generateWeaverStoryReel({ weaverId, productId }) {
  const weaver = await Weaver.findById(weaverId).lean();
  if (!weaver) throw new Error('Weaver not found');
  if (!weaver.story) throw new Error('Weaver has no story — add one first in Admin → Weavers');

  logger.info(`[WeaverStory] Generating reel for weaver: ${weaver.name}`);

  const { campaign, approval } = await createMarketingCampaign({
    productId,
    weaverId,
    type:     'reel',
    platform: 'instagram',
    language: 'en',
  });

  return { campaign, approval, weaver };
}

module.exports = { generateWeaverStoryReel };
