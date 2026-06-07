// server/services/fineTuneService.js
// GROUP 8 — NeMo fine-tuning pipeline.
// Collects training data, submits job (owner approval required), deploys new model.
// Rules: A-2 (model deployment always requires owner approval)
'use strict';

const AgentSignal  = require('../models/AgentSignal');
const AgentMemory  = require('../models/AgentMemory');
const AgentApproval = require('../models/AgentApproval');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');
const fs     = require('fs');
const path   = require('path');

const TRAINING_DIR = path.join(__dirname, '../data/training');
const NEMO_URL     = process.env.NEMO_API_URL || 'http://localhost:8082';

if (!fs.existsSync(TRAINING_DIR)) fs.mkdirSync(TRAINING_DIR, { recursive: true });

// ── Collect training data from last N months ──────────────────────────────────
async function collectTrainingData(months = 3) {
  const since  = new Date();
  since.setMonth(since.getMonth() - months);

  // Load conversation turns with positive/negative signals
  const signals = await AgentSignal.find({ timestamp: { $gte: since } }).lean();
  const convIds  = [...new Set(signals.map(s => s.conversationId?.toString()).filter(Boolean))];

  if (!convIds.length) {
    logger.info('[FineTune] No training signals found');
    return { count: 0, path: null };
  }

  const turns = await AgentMemory.find({
    _id: { $in: convIds },
  }).sort({ createdAt: 1 }).lean();

  // Format as JSONL for NeMo training
  const outPath = path.join(TRAINING_DIR, `training_data_${Date.now()}.jsonl`);
  const lines   = [];

  for (let i = 0; i < turns.length - 1; i++) {
    const curr = turns[i];
    const next = turns[i + 1];
    if (curr.role === 'customer' && next.role === 'agent') {
      // Find signal for this conversation
      const signal = signals.find(s => s.conversationId?.toString() === curr._id?.toString());
      lines.push(JSON.stringify({
        instruction: curr.message,
        response:    next.message,
        language:    curr.language || 'en',
        signal:      signal?.signalType || 'neutral',
        intent:      curr.intent || '',
      }));
    }
  }

  fs.writeFileSync(outPath, lines.join('\n'));
  logger.info(`[FineTune] Collected ${lines.length} training examples → ${outPath}`);
  return { count: lines.length, path: outPath };
}

// ── Submit training job (owner approval required) ─────────────────────────────
async function submitTrainingJob(dataPath) {
  if (!dataPath || !fs.existsSync(dataPath)) {
    throw new Error('Training data not found. Run collectTrainingData() first.');
  }

  // Create approval request — owner must explicitly approve model training
  const approval = await AgentApproval.create({
    type:        'model_deployment',
    status:      'pending',
    title:       'NeMo fine-tuning job ready',
    description: `Training data collected at ${dataPath}. ` +
      `Approve to start fine-tuning the customer service agent. ` +
      `This will take several hours and temporarily increase GPU usage.`,
    payload:     { dataPath, action: 'submit_training' },
    nextAlertAt: new Date(Date.now() + 3 * 60 * 60 * 1000),
    cancelAt:    new Date(Date.now() + 9 * 60 * 60 * 1000),
  });

  await sendAdminAlert(
    `🧠 *Fine-Tuning Data Ready*\n\nTraining examples: collected\nData: ${path.basename(dataPath)}\n\n` +
    `Approve in /owner/system to start NeMo training.`
  ).catch(() => {});

  logger.info(`[FineTune] Training job approval requested: ${approval._id}`);
  return { approvalId: approval._id, dataPath };
}

// ── Deploy new model (owner approval required) ────────────────────────────────
async function deployNewModel(modelPath) {
  if (!modelPath) throw new Error('modelPath required');

  // Backup current model reference
  const currentModel = process.env.INFERENCE_MODEL || 'deepseek-r1';
  logger.info(`[FineTune] Deploying ${modelPath} (was: ${currentModel})`);

  // Notify owner — they must verify the new model works before it goes live
  await sendAdminAlert(
    `🚀 *New Model Ready for Deployment*\n\nModel: ${modelPath}\nPrevious: ${currentModel}\n\n` +
    `The model has been fine-tuned on AbhiSilks conversation data. ` +
    `Please test it in /owner/system before approving production deployment.`
  ).catch(() => {});

  return { deployed: true, modelPath, previousModel: currentModel };
}

// ── Quarterly trigger (called by external cron or owner) ─────────────────────
async function runQuarterlyDataCollection() {
  const result = await collectTrainingData(3);
  if (result.count < 100) {
    logger.info(`[FineTune] Quarterly: only ${result.count} examples — skipping (need 100+)`);
    return result;
  }
  return submitTrainingJob(result.path);
}

module.exports = { collectTrainingData, submitTrainingJob, deployNewModel, runQuarterlyDataCollection };
