// server/services/marketingAgentService.js
// Calls deer-flow for caption generation (EN/HI/TE), creates MediaCampaign pending approval.
//
// INTEGRATION PATTERN (confirmed):
//   deer-flow is a FastAPI server (or can be imported as a library).
//   Option A: HTTP REST if deer-flow server running (DEERFLOW_URL)
//   Option B: subprocess via deer-flow CLI if installed
//   Option C: built-in template fallback (always available)
//
// Rules: C-2 (all media needs owner approval), A-2 (never auto-post)
const MediaCampaign = require('../models/MediaCampaign');
const AgentApproval = require('../models/AgentApproval');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');
const { spawn } = require('child_process');
const path = require('path');

const REPOS_DIR    = process.env.REPOS_DIR    || path.join(__dirname, '../../repos');
const DEERFLOW_URL = process.env.DEERFLOW_URL || 'http://localhost:8100';
const DEERFLOW_DIR = path.join(REPOS_DIR, 'deer-flow');

// ── isAvailable() health check ────────────────────────────────────────────────
async function isDeerFlowAvailable() {
  try {
    const res = await fetch(`${DEERFLOW_URL}/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch { return false; }
}

// ── Generate caption via deer-flow REST API ───────────────────────────────────
async function generateCaptionViaAPI({ productTitle, category, weaverStory = '', language = 'en' }) {
  try {
    const res = await fetch(`${DEERFLOW_URL}/api/run`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        skill:    'caption-writer',
        input: {
          product_name: productTitle,
          fabric:       category,
          weaver:       weaverStory || '',
          language,
        },
      }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`DeerFlow HTTP ${res.status}`);
    const data = await res.json();
    return {
      caption:  data.output?.caption  || '',
      hashtags: data.output?.hashtags || [],
      hook:     data.output?.hook     || '',
      script:   data.output?.script   || '',
    };
  } catch (err) {
    logger.warn(`[Marketing] DeerFlow API error: ${err.message}`);
    return null;
  }
}

// ── Template fallback (always available) ──────────────────────────────────────
function buildTemplateCaption(title, category, language) {
  const templates = {
    en: { caption: `✨ Exquisite ${category} saree — ${title}\n\nHandcrafted with love by our master weavers. Perfect for every occasion. 🌸\n\n📲 Shop now: abhisilks.com`, hashtags: ['#AbhiSilks', '#HandloomSaree', '#SilkSaree', `#${category.replace(/\s/g, '')}`, '#IndianFashion', '#GITagged'] },
    hi: { caption: `✨ बेहतरीन ${category} साड़ी — ${title}\n\nहमारे बुनकरों द्वारा प्यार से तैयार। हर अवसर के लिए उपयुक्त। 🌸`, hashtags: ['#AbhiSilks', '#हथकरघासाड़ी', '#रेशमसाड़ी', `#${category.replace(/\s/g, '')}`] },
    te: { caption: `✨ అద్భుతమైన ${category} చీర — ${title}\n\nమా నేత కళాకారులు ప్రేమతో తయారు చేసిన చీర. 🌸`, hashtags: ['#AbhiSilks', '#హ్యాండ్లూమ్', '#సిల్క్చీర', `#${category.replace(/\s/g, '')}`] },
  };
  return templates[language] || templates.en;
}

// ── Main caption generator (DeerFlow API → template fallback) ────────────────
async function generateCaption({ productTitle, category, weaverStory = '', language = 'en' }) {
  // Try DeerFlow server if available
  const deerFlowUp = await isDeerFlowAvailable();
  if (deerFlowUp) {
    const result = await generateCaptionViaAPI({ productTitle, category, weaverStory, language });
    if (result?.caption) return result;
  }

  // Template fallback
  return buildTemplateCaption(productTitle, category, language);
}

// ── Create campaign pending owner approval ────────────────────────────────────
async function createMarketingCampaign({
  productId, weaverId, type = 'reel', platform = 'instagram',
  rawImages = [], language = 'en',
}) {
  const Product = require('../models/Product');
  const Weaver  = require('../models/Weaver');

  const [product, weaver] = await Promise.all([
    Product.findById(productId).lean(),
    weaverId ? Weaver.findById(weaverId).lean() : null,
  ]);
  if (!product) throw new Error('Product not found');

  const [captionEn, captionHi, captionTe] = await Promise.all([
    generateCaption({ productTitle: product.title, category: product.category, weaverStory: weaver?.story, language: 'en' }),
    generateCaption({ productTitle: product.title, category: product.category, weaverStory: weaver?.story, language: 'hi' }),
    generateCaption({ productTitle: product.title, category: product.category, weaverStory: weaver?.story, language: 'te' }),
  ]);

  const campaign = await MediaCampaign.create({
    productId,
    weaverId:   weaverId || undefined,
    type, platform, language, rawImages,
    hook:       captionEn.hook       || '',
    script:     captionEn.script     || '',
    caption:    captionEn.caption,
    hashtags:   captionEn.hashtags,
    status:     'approval_pending',
    updatedAt:  new Date(),
  });

  const approval = await AgentApproval.create({
    type:        'media_post',
    status:      'pending',
    title:       `New ${type} ready — ${product.title.slice(0, 50)}`,
    description: `A new ${type} has been generated for ${product.title} (${product.category}).\n\nCaption preview:\n${captionEn.caption.slice(0, 200)}…\n\nRequires your approval before posting to ${platform}.`,
    payload:     { campaignId: campaign._id, productId, platform, type },
    campaignId:  campaign._id,
    productId,
    nextAlertAt: new Date(Date.now() + 3 * 60 * 60 * 1000),
    cancelAt:    new Date(Date.now() + 9 * 60 * 60 * 1000),
  });

  await sendAdminAlert(
    `📱 *New ${type.charAt(0).toUpperCase() + type.slice(1)} Ready for Approval*\n\n` +
    `Product: ${product.title}\nPlatform: ${platform}\n\n` +
    `Preview:\n${captionEn.caption.slice(0, 150)}…\n\n` +
    `Approve in Admin → Approvals dashboard.`
  );

  logger.info(`[Marketing] Campaign ${campaign._id} created — awaiting owner approval`);
  return { campaign, approval };
}

module.exports = { createMarketingCampaign, generateCaption, isDeerFlowAvailable };
