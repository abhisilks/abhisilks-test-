// server/services/colabQueueService.js
// Manages the Google Colab GPU job queue. Jobs are polled by Colab notebooks.
// Never blocks the main server — Colab processes jobs asynchronously.
'use strict';

const logger = require('../utils/logger');

// Map jobType to required feature name
const JOB_FEATURE_MAP = {
  reel_generation:  'content_pipeline',
  ambassador_photo: 'virtual_ambassador',
  fraud_analysis:   'fraud_detection',
  virtual_tryon:    'virtual_tryon',
  nemo_training:    'nemo_finetuning',
  image_generation: null, // always allowed
};

async function queueJob(jobType, input, priority = 2) {
  const ColabJob            = require('../models/ColabJob');
  const featureUnlockService = require('./featureUnlockService');

  const requiredFeature = JOB_FEATURE_MAP[jobType];
  if (requiredFeature) {
    const unlocked = await featureUnlockService.isUnlocked(requiredFeature);
    if (!unlocked) {
      return { queued: false, reason: 'FEATURE_LOCKED', feature: requiredFeature };
    }
  }

  const job = await ColabJob.create({ jobType, input, priority, queuedAt: new Date() });

  const position = await ColabJob.countDocuments({
    status: 'queued',
    priority: { $lte: priority },
    queuedAt: { $lt: job.queuedAt },
  });

  logger.info(`[Colab] Queued ${jobType} job ${job._id} at position ${position + 1}`);
  return { queued: true, jobId: job._id, position: position + 1 };
}

async function getNextJob(colabInstanceId) {
  const ColabJob = require('../models/ColabJob');
  const job = await ColabJob.findOneAndUpdate(
    { status: 'queued' },
    { status: 'processing', startedAt: new Date(), colabInstanceId },
    { sort: { priority: 1, queuedAt: 1 }, new: true }
  );
  return job;
}

async function completeJob(jobId, output) {
  const ColabJob = require('../models/ColabJob');

  const job = await ColabJob.findByIdAndUpdate(
    jobId,
    { status: 'completed', completedAt: new Date(), output },
    { new: true }
  );
  if (!job) return { success: false, error: 'Job not found' };

  // Notify relevant service (best-effort, non-blocking)
  _notifyCompletion(job).catch(err =>
    logger.warn(`[Colab] completeJob notify failed for ${jobId}:`, err.message)
  );

  logger.info(`[Colab] Completed ${job.jobType} job ${jobId}`);
  return { success: true };
}

async function _notifyCompletion(job) {
  if (job.jobType === 'nemo_training') {
    const AgentApproval = require('../models/AgentApproval');
    await AgentApproval.create({
      type: 'custom', status: 'pending',
      title: '🤖 Custom AI Training Complete',
      description: 'NeMo fine-tuning finished. Review and approve model deployment.',
      payload: { kind: 'nemo_training_complete', jobId: job._id },
      channel: 'owner',
    });
  }
  // Add handlers for reel_generation, fraud_analysis, virtual_tryon as those services mature
}

async function failJob(jobId, error) {
  const ColabJob  = require('../models/ColabJob');
  const AgentApproval = require('../models/AgentApproval');

  const job = await ColabJob.findById(jobId);
  if (!job) return;

  if (job.retryCount < 3) {
    await ColabJob.findByIdAndUpdate(jobId, {
      status: 'queued',
      retryCount: job.retryCount + 1,
      startedAt: null,
      colabInstanceId: null,
    });
    logger.info(`[Colab] Requeued ${job.jobType} job ${jobId} (retry ${job.retryCount + 1})`);
  } else {
    await ColabJob.findByIdAndUpdate(jobId, {
      status: 'failed',
      error,
      completedAt: new Date(),
    });
    logger.warn(`[Colab] Permanently failed ${job.jobType} job ${jobId}: ${error}`);

    await AgentApproval.create({
      type: 'custom', status: 'pending',
      title: `⚠️ Colab Job Failed: ${job.jobType}`,
      description: `Job ${jobId} failed after 3 attempts. Error: ${error}`,
      payload: { kind: 'colab_job_failed', jobId: jobId.toString(), jobType: job.jobType },
      channel: 'owner',
    }).catch(() => {});
  }
}

async function getQueueStatus() {
  const ColabJob = require('../models/ColabJob');
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);

  const [queued, processing, completedToday, failedToday] = await Promise.all([
    ColabJob.countDocuments({ status: 'queued' }),
    ColabJob.countDocuments({ status: 'processing' }),
    ColabJob.countDocuments({ status: 'completed', completedAt: { $gte: startOfDay } }),
    ColabJob.countDocuments({ status: 'failed',    completedAt: { $gte: startOfDay } }),
  ]);

  // Avg wait: mean time from queuedAt to startedAt for today's completed jobs
  let avgWaitMinutes = 0;
  const recent = await ColabJob.find({
    status: 'completed',
    startedAt: { $exists: true },
    queuedAt:  { $gte: startOfDay },
  }).select('queuedAt startedAt').lean().limit(20);

  if (recent.length > 0) {
    const totalWait = recent.reduce((sum, j) =>
      sum + (j.startedAt - j.queuedAt), 0);
    avgWaitMinutes = Math.round(totalWait / recent.length / 60000);
  }

  return { queued, processing, completed_today: completedToday, failed_today: failedToday, avgWaitMinutes };
}

module.exports = { queueJob, getNextJob, completeJob, failJob, getQueueStatus };
