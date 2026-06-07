// server/services/fraudService.js
// Return fraud analysis — MiniCPM-V + YOLO via wrapper scripts.
//
// INTEGRATION PATTERNS (confirmed):
//   MiniCPM-V  → subprocess: python server/scripts/miniCPM_analyze.py --task return_fraud --video ...
//   ultralytics → subprocess: python server/scripts/yolo_detect.py --source ... --task return_detection
//
// Rules: B-1 (fraud score advisory only — owner always decides), A-2 (no auto-approve)
const FraudCheck = require('../models/FraudCheck');
const AgentApproval = require('../models/AgentApproval');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');
const { spawn } = require('child_process');
const path = require('path');

const SCRIPTS_DIR = path.join(__dirname, '../scripts');

function getFraudLevel(score) {
  if (score >= 80) return 'critical';
  if (score >= 60) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}

// ── isAvailable() health checks ──────────────────────────────────────────────
async function isMiniCpmAvailable() {
  return new Promise(resolve => {
    const p = spawn('python3', ['-c', 'import transformers; print("ok")'], { timeout: 5000 });
    p.on('close', code => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

async function isYoloAvailable() {
  return new Promise(resolve => {
    const p = spawn('python3', ['-c', 'import ultralytics; print("ok")'], { timeout: 5000 });
    p.on('close', code => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

// ── Run MiniCPM-V fraud analysis ──────────────────────────────────────────────
async function runMiniCpmAnalysis(videoPath) {
  const modelPath = process.env.MINICPM_MODEL_PATH || '';
  const scriptPath = path.join(SCRIPTS_DIR, 'miniCPM_analyze.py');
  return runPythonScript(scriptPath, [
    '--task', 'return_fraud',
    '--video', videoPath,
    ...(modelPath ? ['--model-path', modelPath] : []),
  ], { score: 0, findings: 'Analysis unavailable — miniCPM_analyze.py not found', flags: [] });
}

// ── Run YOLO object detection ─────────────────────────────────────────────────
async function runYoloDetection(videoPath) {
  const yoloModel  = process.env.YOLO_MODEL_PATH || 'yolo11n.pt';
  const scriptPath = path.join(SCRIPTS_DIR, 'yolo_detect.py');
  return runPythonScript(scriptPath, [
    '--source', videoPath,
    '--task',   'return_detection',
    '--model',  yoloModel,
  ], { score: 0, objects_detected: [], flags: [] });
}

// ── Main fraud analysis pipeline ──────────────────────────────────────────────
async function analyseReturn({ returnId, orderId, userId, videoPath }) {
  const fraudCheck = await FraudCheck.create({
    returnId, orderId, userId,
    status:    'processing',
    videoPath,
    processingStartedAt: new Date(),
  });

  try {
    logger.info(`[Fraud] Analysing return ${returnId}`);

    const [miniCpmResult, yoloResult] = await Promise.all([
      runMiniCpmAnalysis(videoPath),
      runYoloDetection(videoPath),
    ]);

    const fraudScore = Math.round((miniCpmResult.score || 0) * 0.6 + (yoloResult.score || 0) * 0.4);
    const fraudLevel = getFraudLevel(fraudScore);
    const summary    = buildSummary(fraudScore, fraudLevel, miniCpmResult, yoloResult);

    await FraudCheck.findByIdAndUpdate(fraudCheck._id, {
      status:               'completed',
      miniCpmScore:         miniCpmResult.score         || 0,
      miniCpmFindings:      miniCpmResult.findings       || '',
      miniCpmFlags:         miniCpmResult.flags          || [],
      yoloScore:            yoloResult.score             || 0,
      yoloObjectsDetected:  yoloResult.objects_detected  || [],
      yoloFlags:            yoloResult.flags             || [],
      fraudScore, fraudLevel, summary,
      rawMiniCpmOutput:     miniCpmResult,
      rawYoloOutput:        yoloResult,
      processingFinishedAt: new Date(),
      updatedAt:            new Date(),
    });

    const approval = await AgentApproval.create({
      type:        'return_decision',
      status:      'pending',
      title:       `Return Review Required — Fraud Score: ${fraudScore}/100 (${fraudLevel.toUpperCase()})`,
      description: summary,
      payload:     { returnId, orderId, fraudCheckId: fraudCheck._id, fraudScore, fraudLevel },
      returnId, orderId,
      nextAlertAt: new Date(Date.now() + 3 * 60 * 60 * 1000),
      cancelAt:    new Date(Date.now() + 9 * 60 * 60 * 1000),
    });

    const emoji = (fraudLevel === 'critical' || fraudLevel === 'high') ? '🚨' : '📋';
    await sendAdminAlert(
      `${emoji} *Return Analysis Complete*\n\n` +
      `Fraud Score: *${fraudScore}/100* (${fraudLevel.toUpperCase()})\n\n` +
      summary.slice(0, 300) +
      `\n\nReview in Admin → Approvals dashboard.`
    );

    logger.info(`[Fraud] Analysis complete — score: ${fraudScore} (${fraudLevel})`);
    return { fraudCheck: await FraudCheck.findById(fraudCheck._id).lean(), approval };

  } catch (err) {
    await FraudCheck.findByIdAndUpdate(fraudCheck._id, { status: 'failed', error: err.message, updatedAt: new Date() });
    logger.error(`[Fraud] Analysis failed for ${returnId}: ${err.message}`);
    throw err;
  }
}

function buildSummary(score, level, miniCpm, yolo) {
  const lines = [`Fraud analysis complete. Overall score: ${score}/100 (${level}).`];
  if (miniCpm.findings) lines.push(`Vision analysis: ${miniCpm.findings}`);
  if (miniCpm.flags?.length)           lines.push(`Vision flags: ${miniCpm.flags.join(', ')}`);
  if (yolo.objects_detected?.length)   lines.push(`Objects detected: ${yolo.objects_detected.join(', ')}`);
  if (yolo.flags?.length)              lines.push(`Detection flags: ${yolo.flags.join(', ')}`);
  lines.push('NOTE: This score is advisory only. Owner decision is required for all returns (Rule B-1).');
  return lines.join('\n');
}

function runPythonScript(scriptPath, args, fallback) {
  const fs = require('fs');
  if (!fs.existsSync(scriptPath)) {
    logger.warn(`[Fraud] Script not found: ${scriptPath}`);
    return Promise.resolve(fallback);
  }
  return new Promise(resolve => {
    const proc = spawn('python3', [scriptPath, ...args], { timeout: 90_000 });
    let stdout = '', stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      try { resolve(JSON.parse(stdout)); }
      catch { resolve({ ...fallback, error: stderr.slice(0, 200) }); }
    });
    proc.on('error', () => resolve(fallback));
  });
}

// ── GROUP 9: pixel-agents detailed pixel-level analysis ─────────────────────
async function analyzePixelDetail(imageUrl) {
  const pixelScriptPath = path.join(SCRIPTS_DIR, 'pixel_agents_analyze.py');
  if (!fs.existsSync(pixelScriptPath)) {
    logger.debug('[Fraud] pixel_agents_analyze.py not found — skipping pixel detail');
    return null;
  }
  return runPythonScript(pixelScriptPath, ['--image', imageUrl], null);
}

module.exports = { analyseReturn, isMiniCpmAvailable, isYoloAvailable, analyzePixelDetail };
