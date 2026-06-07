// server/controllers/approvalController.js
// Owner HITL dashboard — list pending approvals, process approve/reject.
// Rules: A-2 (all items in list need owner approval), C-3 (3h/6h/9h re-alert)
const AgentApproval = require('../models/AgentApproval');
const MediaCampaign = require('../models/MediaCampaign');
const Return        = require('../models/Return');
const { sendAdminAlert } = require('../services/whatsappService');
const n8nService    = require('../services/n8nService');
const auditService  = require('../services/auditService');
const logger = require('../utils/logger');

// ── GET /api/approvals — list pending ─────────────────────────────────────────
const getPendingApprovals = async (req, res, next) => {
  try {
    const { type, status = 'pending' } = req.query;
    const query = { status };
    if (type) query.type = type;

    const approvals = await AgentApproval.find(query)
      .sort({ createdAt: -1 })
      .populate('orderId',    'orderNumber totalAmount customerInfo')
      .populate('returnId',   'returnId orderNumber')
      .populate('campaignId', 'type platform status videoPath thumbnailPath caption')
      .populate('productId',  'title imageUrl category')
      .lean();

    return res.json(approvals);
  } catch (err) { next(err); }
};

// ── POST /api/approvals/:id/approve ──────────────────────────────────────────
const approve = async (req, res, next) => {
  try {
    const { notes = '' } = req.body;
    const approval = await AgentApproval.findById(req.params.id);
    if (!approval)                    return res.status(404).json({ message: 'Approval not found' });
    if (approval.status !== 'pending') return res.status(400).json({ message: 'Already decided' });

    approval.status    = 'approved';
    approval.decidedAt = new Date();
    approval.decidedBy = req.user._id;
    approval.ownerNotes= notes;
    approval.updatedAt = new Date();
    await approval.save();

    // Execute downstream action based on type
    await executeApprovedAction(approval);

    auditService.logApproval(req.user._id, req.user.role, approval._id, 'approve', notes).catch(() => {});
    logger.info(`[Approval] APPROVED by owner: ${approval.type} — ${approval.title}`);
    return res.json(approval);
  } catch (err) { next(err); }
};

// ── POST /api/approvals/:id/reject ────────────────────────────────────────────
const reject = async (req, res, next) => {
  try {
    const { notes = '' } = req.body;
    const approval = await AgentApproval.findById(req.params.id);
    if (!approval)                    return res.status(404).json({ message: 'Approval not found' });
    if (approval.status !== 'pending') return res.status(400).json({ message: 'Already decided' });

    approval.status    = 'rejected';
    approval.decidedAt = new Date();
    approval.decidedBy = req.user._id;
    approval.ownerNotes= notes;
    approval.updatedAt = new Date();
    await approval.save();

    // Execute downstream rejection logic
    await executeRejectedAction(approval);

    auditService.logApproval(req.user._id, req.user.role, approval._id, 'reject', notes).catch(() => {});
    logger.info(`[Approval] REJECTED by owner: ${approval.type} — ${approval.title}`);
    return res.json(approval);
  } catch (err) { next(err); }
};

// ── GET /api/approvals/history ────────────────────────────────────────────────
const getHistory = async (req, res, next) => {
  try {
    const { limit = 50, page = 1 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const approvals = await AgentApproval.find({ status: { $ne: 'pending' } })
      .sort({ decidedAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();
    const total = await AgentApproval.countDocuments({ status: { $ne: 'pending' } });
    return res.json({ approvals, total });
  } catch (err) { next(err); }
};

// ── Cron: process approval re-alerts and cancellations (C-3) ─────────────────
const processApprovalTimers = async (req, res, next) => {
  try {
    const now = new Date();

    // Auto-cancel at 9h timeout (C-3)
    const toCancel = await AgentApproval.find({ status: 'pending', cancelAt: { $lte: now } });
    for (const a of toCancel) {
      a.status    = 'cancelled';
      a.updatedAt = new Date();
      await a.save();
      logger.info(`[Approval] Auto-cancelled (9h timeout): ${a.type} — ${a.title}`);
      if (a.campaignId) {
        await MediaCampaign.findByIdAndUpdate(a.campaignId, { status: 'failed', rejectedReason: 'Owner approval timeout (9h)', updatedAt: new Date() });
      }
    }

    // Re-alerts (C-3: 3h and 6h)
    const toAlert = await AgentApproval.find({ status: 'pending', nextAlertAt: { $lte: now } });
    for (const a of toAlert) {
      const createdHoursAgo = (now - a.createdAt) / (1000 * 60 * 60);
      const alertNum        = a.alertSentAt.length + 1;

      await sendAdminAlert(
        `⏰ *Approval Reminder #${alertNum}*\n\n` +
        `*${a.title}*\n${a.description.slice(0, 200)}…\n\n` +
        `Waiting ${Math.round(createdHoursAgo)}h. ` +
        `${createdHoursAgo >= 6 ? 'Will auto-cancel in 3 more hours if no action.' : 'Please review in Admin → Approvals.'}`
      );

      a.alertSentAt.push(now);
      a.nextAlertAt  = a.alertSentAt.length < 2
        ? new Date(now.getTime() + 3 * 60 * 60 * 1000) // 3h → 6h
        : null; // after 2nd re-alert, no more (cancel at 9h handles it)
      a.updatedAt    = new Date();
      await a.save();
    }

    return res.json({ cancelled: toCancel.length, alerted: toAlert.length });
  } catch (err) { next(err); }
};

// ── Downstream actions on approval ───────────────────────────────────────────
async function executeApprovedAction(approval) {
  try {
    if (approval.type === 'media_post' && approval.campaignId) {
      // Mark approved first
      await MediaCampaign.findByIdAndUpdate(approval.campaignId, {
        status:     'approved',
        approvedAt: new Date(),
        approvedBy: approval.decidedBy,
        updatedAt:  new Date(),
      });

      // Trigger n8n posting workflow
      const campaign = await MediaCampaign.findById(approval.campaignId).lean();
      if (campaign) {
        // Set status to 'posting' before triggering
        await MediaCampaign.findByIdAndUpdate(approval.campaignId, {
          status: 'posting', updatedAt: new Date(),
        });

        const { platform, videoPath, caption, hashtags, type } = campaign;
        const videoUrl = videoPath || '';

        if (platform === 'instagram' || platform === 'all') {
          n8nService.postToInstagram(approval.campaignId, videoUrl, caption, hashtags)
            .catch(err => logger.error(`[Approval] Instagram post error: ${err.message}`));
        }
        if (platform === 'youtube' || platform === 'all') {
          n8nService.postToYouTube(approval.campaignId, videoUrl, caption, caption)
            .catch(err => logger.error(`[Approval] YouTube post error: ${err.message}`));
        }
        if (platform === 'whatsapp') {
          n8nService.postToFacebook(approval.campaignId, videoUrl, caption)
            .catch(err => logger.error(`[Approval] Facebook post error: ${err.message}`));
        }
      }
    }

    if (approval.type === 'return_decision' && approval.returnId) {
      await Return.findByIdAndUpdate(approval.returnId, {
        returnStatus: 'approved',
        adminAction:  'accepted',
        adminNotes:   approval.ownerNotes,
        updatedAt:    new Date(),
      });
    }
  } catch (err) {
    logger.error(`[Approval] executeApprovedAction error: ${err.message}`);
  }
}

async function executeRejectedAction(approval) {
  try {
    if (approval.type === 'media_post' && approval.campaignId) {
      await MediaCampaign.findByIdAndUpdate(approval.campaignId, {
        status:          'rejected',
        rejectedReason:  approval.ownerNotes || 'Rejected by owner',
        updatedAt:       new Date(),
      });
    }

    if (approval.type === 'return_decision' && approval.returnId) {
      await Return.findByIdAndUpdate(approval.returnId, {
        returnStatus: 'rejected',
        adminAction:  'rejected',
        adminNotes:   approval.ownerNotes,
        updatedAt:    new Date(),
      });
    }
  } catch (err) {
    logger.error(`[Approval] executeRejectedAction error: ${err.message}`);
  }
}

module.exports = { getPendingApprovals, approve, reject, getHistory, processApprovalTimers };
