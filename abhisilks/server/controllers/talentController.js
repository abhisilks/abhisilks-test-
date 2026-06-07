// server/controllers/talentController.js
// Virtual ambassador management — identity files, dual consent tracking.
// Rules: C-2 (both approvals required), talentApprovalService enforces gate.
const Talent = require('../models/Talent');
const { requestMomVoiceConsent, requestOwnerVisualApproval } = require('../services/talentApprovalService');
const logger = require('../utils/logger');

// ── GET /api/talent ───────────────────────────────────────────────────────────
const getTalent = async (req, res, next) => {
  try {
    const talent = await Talent.findOne({ slug: 'main' }).lean();
    return res.json(talent || { configured: false });
  } catch (err) { next(err); }
};

// ── POST /api/talent — create/upsert ambassador profile ──────────────────────
const upsertTalent = async (req, res, next) => {
  try {
    const { name, faceEmbeddingPath, voiceModelPath, referenceImagePaths, momWhatsappPhone, cadamConfig, voiceboxConfig } = req.body;
    const talent = await Talent.findOneAndUpdate(
      { slug: 'main' },
      { name, faceEmbeddingPath, voiceModelPath, referenceImagePaths, momWhatsappPhone, cadamConfig, voiceboxConfig, updatedAt: new Date() },
      { upsert: true, new: true }
    );
    logger.info('[Talent] Ambassador profile updated');
    return res.json(talent);
  } catch (err) { next(err); }
};

// ── POST /api/talent/request-mom-consent ─────────────────────────────────────
const requestMomConsent = async (req, res, next) => {
  try {
    const { contentDescription, campaignId } = req.body;
    if (!contentDescription) return res.status(400).json({ message: 'contentDescription required' });
    const result = await requestMomVoiceConsent({ contentDescription, campaignId });
    return res.json(result);
  } catch (err) { next(err); }
};

// ── POST /api/talent/request-owner-approval ──────────────────────────────────
const requestOwnerApproval = async (req, res, next) => {
  try {
    const { contentDescription, campaignId, previewUrl } = req.body;
    if (!contentDescription) return res.status(400).json({ message: 'contentDescription required' });
    const approval = await requestOwnerVisualApproval({ contentDescription, campaignId, previewUrl });
    return res.json(approval);
  } catch (err) { next(err); }
};

// ── POST /api/talent/set-active ───────────────────────────────────────────────
const setActive = async (req, res, next) => {
  try {
    const talent = await Talent.findOne({ slug: 'main' });
    if (!talent) return res.status(404).json({ message: 'No ambassador configured' });
    if (!talent.isVoiceConsentGiven || !talent.isVisualApproved) {
      return res.status(400).json({ message: 'Both mom voice consent and owner visual approval required before activating' });
    }
    talent.isActive  = req.body.active !== false;
    talent.updatedAt = new Date();
    await talent.save();
    return res.json(talent);
  } catch (err) { next(err); }
};

module.exports = { getTalent, upsertTalent, requestMomConsent, requestOwnerApproval, setActive };
