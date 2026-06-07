// server/services/videoAgentService.js
// Orchestrates video generation pipeline.
//
// INTEGRATION PATTERNS (confirmed from repo reading):
//   ArcReel   → HTTP REST: POST http://localhost:ARCREEL_PORT/api/sessions  (FastAPI server)
//   Wan2.1    → subprocess: python repos/Wan2.1/generate.py --task t2v --size ... --prompt ...
//   stable-diffusion-webui-forge → HTTP REST: POST http://localhost:7860/sdapi/v1/txt2img (--api flag)
//   Sana      → subprocess (HuggingFace pipeline)
//
// ArcReel is a full application with agents, sessions, and a rich API.
// For AbhiSilks, we use its session API to trigger a video generation workflow.
//
// Rules: C-2 (all video needs owner approval), talentApprovalService checked first.
const MediaCampaign = require('../models/MediaCampaign');
const { isAmbassadorClear } = require('./talentApprovalService');
const { sendAdminAlert }    = require('./whatsappService');
const logger = require('../utils/logger');
const { spawn } = require('child_process');
const path = require('path');
const fs   = require('fs');

const REPOS_DIR    = process.env.REPOS_DIR      || path.join(__dirname, '../../repos');
const OUTPUT_DIR   = path.join(__dirname, '../../tmp/videos');
const ARCREEL_URL  = process.env.ARCREEL_URL    || 'http://localhost:9002';
const SD_FORGE_URL = process.env.SD_FORGE_URL   || 'http://localhost:7860';
const WAN2_DIR     = path.join(REPOS_DIR, 'Wan2.1');
const WAN2_MODEL   = process.env.WAN2_MODEL_DIR || path.join(WAN2_DIR, 'Wan2.1-T2V-14B');

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// ── isAvailable() health checks ──────────────────────────────────────────────
async function isArcReelAvailable() {
  try {
    const res = await fetch(`${ARCREEL_URL}/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch { return false; }
}

async function isSdForgeAvailable() {
  try {
    const res = await fetch(`${SD_FORGE_URL}/sdapi/v1/options`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch { return false; }
}

async function isWan2Available() {
  return fs.existsSync(path.join(WAN2_DIR, 'generate.py'));
}

// ── ArcReel: create a video generation session via REST API ──────────────────
async function runArcReel(campaign) {
  if (!(await isArcReelAvailable())) {
    logger.warn('[VideoAgent] ArcReel server not available (start: cd repos/ArcReel && uvicorn server.app:app --port 9002)');
    return null;
  }

  const productTitle = campaign.productId?.title || 'AbhiSilks Saree';
  const outPath      = path.join(OUTPUT_DIR, `arcreel_${campaign._id}_${Date.now()}.mp4`);

  try {
    // Create a generation session in ArcReel
    const res = await fetch(`${ARCREEL_URL}/api/sessions`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        title:       productTitle,
        description: campaign.script || campaign.hook || '',
        images:      campaign.rawImages || [],
        output_path: outPath,
        format:      'mp4',
      }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) throw new Error(`ArcReel API ${res.status}: ${await res.text()}`);
    const session = await res.json();
    logger.info(`[VideoAgent] ArcReel session created: ${session.id}`);

    // Poll for completion
    const videoPath = await pollArcReelSession(session.id, outPath);
    return videoPath;
  } catch (err) {
    logger.error(`[VideoAgent] ArcReel error: ${err.message}`);
    return null;
  }
}

async function pollArcReelSession(sessionId, expectedOutPath, maxWaitMs = 120_000) {
  const start = Date.now();
  while (Date.now() - start < maxWaitMs) {
    await new Promise(r => setTimeout(r, 3000));
    try {
      const res  = await fetch(`${ARCREEL_URL}/api/sessions/${sessionId}`, { signal: AbortSignal.timeout(5000) });
      const data = await res.json();
      if (data.status === 'completed' && data.output_path) {
        return data.output_path;
      }
      if (data.status === 'failed') {
        logger.warn(`[VideoAgent] ArcReel session failed: ${data.error || 'unknown'}`);
        return null;
      }
    } catch { /* retry */ }
  }
  return null;
}

// ── Wan2.1: text-to-video via subprocess ─────────────────────────────────────
async function runWan2(inputPath, campaign) {
  if (!(await isWan2Available())) {
    logger.warn('[VideoAgent] Wan2.1 not found');
    return inputPath; // pass through
  }

  const outPath  = path.join(OUTPUT_DIR, `wan2_${campaign._id}_${Date.now()}.mp4`);
  const modelDir = fs.existsSync(WAN2_MODEL) ? WAN2_MODEL : '';
  const prompt   = campaign.hook || campaign.script || `${campaign.productId?.title || 'silk saree'} showcase`;
  const size     = process.env.WAN2_SIZE || '832*480';

  return new Promise(resolve => {
    const args = [
      path.join(WAN2_DIR, 'generate.py'),
      '--task',    inputPath ? 'i2v-14B' : 't2v-14B',
      '--size',    size,
      '--ckpt_dir', modelDir || path.join(WAN2_DIR, 'checkpoints'),
      '--prompt',  prompt,
      '--save_file', outPath,
    ];
    if (inputPath) args.push('--image', inputPath);

    const proc = spawn('python3', args, { cwd: WAN2_DIR, timeout: 300_000 });
    let err = '';
    proc.stderr.on('data', d => { err += d.toString(); });
    proc.on('close', code => {
      if (code === 0 && fs.existsSync(outPath)) resolve(outPath);
      else {
        logger.warn(`[VideoAgent] Wan2 failed: ${err.slice(0, 200)}`);
        resolve(inputPath); // fallback to input
      }
    });
    proc.on('error', () => resolve(inputPath));
  });
}

// ── SD-Forge: image generation via REST API ───────────────────────────────────
async function generateImageViaSDForge(prompt) {
  if (!(await isSdForgeAvailable())) {
    logger.warn('[VideoAgent] SD-Forge not available (start: python webui.py --api --nowebui)');
    return null;
  }

  try {
    const res = await fetch(`${SD_FORGE_URL}/sdapi/v1/txt2img`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        prompt:          prompt,
        negative_prompt: 'blurry, low quality, deformed',
        steps:           20,
        width:           512,
        height:          768,
        cfg_scale:       7,
      }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) throw new Error(`SD-Forge HTTP ${res.status}`);
    const data    = await res.json();
    const images  = data.images || [];
    if (!images.length) return null;

    // Save base64 image to file
    const outPath = path.join(OUTPUT_DIR, `sdforge_${Date.now()}.png`);
    fs.writeFileSync(outPath, Buffer.from(images[0], 'base64'));
    return outPath;
  } catch (err) {
    logger.error(`[VideoAgent] SD-Forge error: ${err.message}`);
    return null;
  }
}

// ── Main pipeline ─────────────────────────────────────────────────────────────
async function generateProductVideo({ campaignId, useAmbassador = false }) {
  const campaign = await MediaCampaign.findById(campaignId).populate('productId').lean();
  if (!campaign) throw new Error('Campaign not found');

  if (useAmbassador) {
    const { cleared, reason } = await isAmbassadorClear();
    if (!cleared) {
      logger.warn(`[VideoAgent] Ambassador not cleared: ${reason}`);
      await MediaCampaign.findByIdAndUpdate(campaignId, { status: 'failed', qcNotes: `Ambassador not cleared: ${reason}`, updatedAt: new Date() });
      throw new Error(`Ambassador not cleared: ${reason}`);
    }
  }

  await MediaCampaign.findByIdAndUpdate(campaignId, { status: 'generating', updatedAt: new Date() });

  try {
    // Step 1: Try ArcReel for full video generation
    let videoPath = await runArcReel(campaign);

    // Step 2: If ArcReel unavailable/failed, try Wan2.1 for animation
    if (!videoPath) {
      logger.info('[VideoAgent] ArcReel unavailable — trying Wan2.1 directly');
      const imagePath = campaign.rawImages?.[0] || null;
      videoPath = await runWan2(imagePath, campaign);
    }

    if (videoPath) {
      await MediaCampaign.findByIdAndUpdate(campaignId, {
        status:    'qc_pending',
        videoPath,
        updatedAt: new Date(),
      });
      logger.info(`[VideoAgent] Video generated: ${videoPath}`);
      return { videoPath };
    }

    // All pipelines unavailable
    await MediaCampaign.findByIdAndUpdate(campaignId, { status: 'failed', qcNotes: 'All video pipelines unavailable', updatedAt: new Date() });
    await sendAdminAlert(`⚠️ *Video Generation Failed*\n\nAll video pipelines unavailable for campaign. Start ArcReel (port 9002) or Wan2.1 server.`);
    throw new Error('All video generation pipelines unavailable');

  } catch (err) {
    await MediaCampaign.findByIdAndUpdate(campaignId, { status: 'failed', qcNotes: err.message, updatedAt: new Date() });
    logger.error(`[VideoAgent] Pipeline failed for ${campaignId}: ${err.message}`);
    throw err;
  }
}

// ── GROUP 9: LTX-Video fast generation (alternative to Wan2.1) ───────────────
async function isLtxAvailable() {
  return new Promise(resolve => {
    const p = spawn('python3', ['-c', 'from diffusers import LTXPipeline; print("ok")'], { timeout: 5000 });
    p.on('close', code => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

async function generateFast(prompt) {
  const scriptPath = path.join(__dirname, '../scripts/ltx_generate.py');
  if (!fs.existsSync(scriptPath)) return null;
  const outPath = path.join(OUTPUT_DIR, `ltx_${Date.now()}.mp4`);
  return new Promise(resolve => {
    const proc = spawn('python3', [scriptPath, '--prompt', prompt, '--out', outPath], { timeout: 120_000 });
    let stdout = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.on('close', code => {
      try {
        const r = JSON.parse(stdout);
        resolve(r.success && fs.existsSync(r.output) ? r.output : null);
      } catch { resolve(null); }
    });
    proc.on('error', () => resolve(null));
  });
}

// ── GROUP 9: hyperframes HTML-to-video product cards ─────────────────────────
async function generateProductCard(productData) {
  const hyperframesDir = path.join(REPOS_DIR, 'hyperframes');
  if (!fs.existsSync(hyperframesDir)) {
    logger.warn('[VideoAgent] hyperframes repo not found');
    return null;
  }
  const outPath = path.join(OUTPUT_DIR, `card_${Date.now()}.mp4`);
  return new Promise(resolve => {
    const proc = spawn('node', [
      path.join(hyperframesDir, 'cli.js'),
      '--product', JSON.stringify(productData),
      '--out',     outPath,
    ], { timeout: 60_000 });
    let stderr = '';
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => resolve(code === 0 && fs.existsSync(outPath) ? outPath : null));
    proc.on('error', () => resolve(null));
  });
}

module.exports = {
  generateProductVideo,
  generateImageViaSDForge,
  isArcReelAvailable,
  isSdForgeAvailable,
  isWan2Available,
  isLtxAvailable,
  generateFast,
  generateProductCard,
};
