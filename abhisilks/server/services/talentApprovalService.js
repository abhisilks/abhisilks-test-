// server/services/talentApprovalService.js
// Dual consent gate: mom voice + owner visual — BOTH required before any ambassador content.
// Rules: C-2 (never auto-publish ambassador content), A-2 (always owner approval)
const Talent = require('../models/Talent');
const AgentApproval = require('../models/AgentApproval');
const { sendTextMessage, sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');

// ── Check if ambassador is cleared for content generation ─────────────────────
async function isAmbassadorClear() {
  const talent = await Talent.findOne({ slug: 'main' }).lean();
  if (!talent) return { cleared: false, reason: 'NO_AMBASSADOR_CONFIGURED' };
  if (!talent.isVoiceConsentGiven) return { cleared: false, reason: 'MOM_VOICE_CONSENT_MISSING' };
  if (!talent.isVisualApproved)    return { cleared: false, reason: 'OWNER_VISUAL_APPROVAL_MISSING' };
  if (!talent.isActive)            return { cleared: false, reason: 'AMBASSADOR_INACTIVE' };
  return { cleared: true, talent };
}

// ── Request mom voice consent via WhatsApp ─────────────────────────────────────
async function requestMomVoiceConsent({ contentDescription, campaignId }) {
  const talent = await Talent.findOne({ slug: 'main' });
  if (!talent?.momWhatsappPhone) {
    logger.warn('[Talent] Mom WhatsApp phone not configured');
    return { sent: false, reason: 'MOM_PHONE_NOT_CONFIGURED' };
  }

  const message =
    `🙏 *AbhiSilks Voice Consent Request*\n\n` +
    `Namaskar! We would like to use your voice recording for the following content:\n\n` +
    `📽️ *${contentDescription}*\n\n` +
    `Please reply *YES* to approve or *NO* to decline.\n\n` +
    `This approval is for this specific content only. 🌸`;

  const result = await sendTextMessage(talent.momWhatsappPhone, message);

  if (result.sent) {
    logger.info(`[Talent] Mom voice consent requested for campaign ${campaignId}`);
  }

  return result;
}

// ── Create owner approval for ambassador visual content ───────────────────────
async function requestOwnerVisualApproval({ contentDescription, campaignId, previewUrl = '' }) {
  const approval = await AgentApproval.create({
    type:        'media_post',
    status:      'pending',
    title:       `Ambassador Content Approval — ${contentDescription.slice(0, 60)}`,
    description: `New ambassador content ready for review:\n\n${contentDescription}${previewUrl ? `\n\nPreview: ${previewUrl}` : ''}\n\nRequires owner visual approval AND mom voice consent before publishing.`,
    payload:     { campaignId, previewUrl, contentDescription },
    campaignId,
    nextAlertAt: new Date(Date.now() + 3 * 60 * 60 * 1000),
    cancelAt:    new Date(Date.now() + 9 * 60 * 60 * 1000),
  });

  await sendAdminAlert(
    `🎬 *Ambassador Content Ready for Review*\n\n` +
    `${contentDescription}\n\n` +
    `${previewUrl ? `Preview: ${previewUrl}\n\n` : ''}` +
    `Please approve in Admin → Approvals dashboard.`
  );

  return approval;
}

// ── Process mom's WhatsApp reply (YES/NO) ─────────────────────────────────────
async function processMomConsentReply(phone, message) {
  const talent = await Talent.findOne({ slug: 'main' });
  if (!talent || talent.momWhatsappPhone !== phone) return false;

  const upper = message.trim().toUpperCase();
  if (upper === 'YES' || upper === 'हाँ' || upper === 'అవును') {
    talent.isVoiceConsentGiven  = true;
    talent.voiceConsentGivenAt  = new Date();
    talent.voiceConsentMethod   = 'whatsapp_confirmation';
    await talent.save();
    logger.info('[Talent] Mom voice consent GRANTED via WhatsApp');
    await sendAdminAlert('✅ *Mom Voice Consent Granted*\n\nAmbassador voice is now approved for pending content.');
    return true;
  }

  if (upper === 'NO' || upper === 'नहीं' || upper === 'కాదు') {
    logger.info('[Talent] Mom voice consent DECLINED via WhatsApp');
    await sendAdminAlert('❌ *Mom Voice Consent Declined*\n\nAmbassador content on hold — mom declined voice use. Please check pending campaigns.');
    return false;
  }

  return null; // unknown reply — ignore
}

module.exports = { isAmbassadorClear, requestMomVoiceConsent, requestOwnerVisualApproval, processMomConsentReply };
