// server/controllers/tryOnController.js
// Virtual try-on — product image + customer photo → overlay result via miniCPM-V.
//
// INTEGRATION PATTERN (confirmed):
//   MiniCPM-V is a Python library (transformers). Used via wrapper script:
//   python server/scripts/miniCPM_analyze.py --task virtual_tryon ...
//   python server/scripts/miniCPM_analyze.py --task size_analysis ...
//
const SizeProfile = require('../models/SizeProfile');
const logger = require('../utils/logger');
const { spawn } = require('child_process');
const path = require('path');
const fs   = require('fs');

const SCRIPTS_DIR = path.join(__dirname, '../scripts');
const OUTPUT_DIR  = path.join(__dirname, '../../tmp/tryon');
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// ── POST /api/tryon/analyze ───────────────────────────────────────────────────
const analyze = async (req, res, next) => {
  try {
    const productImageUrl = req.body.productImageUrl;
    const customerPhoto   = req.file?.path;

    if (!productImageUrl || !customerPhoto)
      return res.status(400).json({ message: 'productImageUrl and customerPhoto required' });

    const outPath    = path.join(OUTPUT_DIR, `tryon_${req.user._id}_${Date.now()}.png`);
    const scriptPath = path.join(SCRIPTS_DIR, 'miniCPM_analyze.py');

    if (!fs.existsSync(scriptPath)) {
      logger.warn('[TryOn] miniCPM_analyze.py not found — returning mock response');
      return res.json({ resultUrl: productImageUrl, mock: true, message: 'Try-on feature coming soon!' });
    }

    await runPython(scriptPath, [
      '--task',           'virtual_tryon',
      '--customer-photo', customerPhoto,
      '--product-image',  productImageUrl,
      '--out',            outPath,
    ]);

    if (!fs.existsSync(outPath))
      return res.status(500).json({ message: 'Try-on generation failed' });

    // Also update size profile if user is logged in
    const sizeInfo = await runSizeAnalysis(customerPhoto);
    if (sizeInfo && req.user) {
      await SizeProfile.findOneAndUpdate(
        { userId: req.user._id },
        { ...sizeInfo, userId: req.user._id, photoUrl: customerPhoto, updatedAt: new Date() },
        { upsert: true }
      );
    }

    const resultUrl = `/tmp/tryon/${path.basename(outPath)}`;
    logger.info(`[TryOn] Generated for user ${req.user._id}`);
    return res.json({ resultUrl, sizeInfo });
  } catch (err) { next(err); }
};

// ── POST /api/tryon/size-estimate ─────────────────────────────────────────────
const sizeEstimate = async (req, res, next) => {
  try {
    const customerPhoto = req.file?.path;
    if (!customerPhoto) return res.status(400).json({ message: 'Photo required' });

    const sizeInfo = await runSizeAnalysis(customerPhoto);
    if (!sizeInfo) return res.json({ available: false, message: 'Size estimation unavailable' });

    if (req.user) {
      await SizeProfile.findOneAndUpdate(
        { userId: req.user._id },
        { ...sizeInfo, userId: req.user._id, photoUrl: customerPhoto, isSelfReported: false, updatedAt: new Date() },
        { upsert: true }
      );
    }

    return res.json(sizeInfo);
  } catch (err) { next(err); }
};

async function runSizeAnalysis(photoPath) {
  const scriptPath = path.join(SCRIPTS_DIR, 'miniCPM_analyze.py');
  if (!fs.existsSync(scriptPath)) return null;

  return new Promise((resolve) => {
    const proc = spawn('python3', [scriptPath, '--task', 'size_analysis', '--photo', photoPath], { timeout: 30_000 });
    let out = '';
    proc.stdout.on('data', d => { out += d.toString(); });
    proc.on('close', () => { try { resolve(JSON.parse(out)); } catch { resolve(null); } });
    proc.on('error', () => resolve(null));
  });
}

function runPython(script, args) {
  return new Promise((resolve, reject) => {
    const proc = spawn('python3', [script, ...args], { timeout: 60_000 });
    let err = '';
    proc.stderr.on('data', d => { err += d.toString(); });
    proc.on('close', code => code === 0 ? resolve() : reject(new Error(err.slice(0, 300))));
    proc.on('error', reject);
  });
}

module.exports = { analyze, sizeEstimate };
