// server/routes/sizeEstimator.js
'use strict';
const router     = require('express').Router();
const multer     = require('multer');
const path       = require('path');
const fs         = require('fs');
const { spawn }  = require('child_process');
const logger     = require('../utils/logger');
const { authMiddleware } = require('../middleware/auth');
const SizeProfile = require('../models/SizeProfile');

let cloudinary;
try { cloudinary = require('../utils/cloudinary'); } catch { cloudinary = null; }

const tmpDir = path.join(__dirname, '../../tmp/size');
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

const upload = multer({ dest: tmpDir, limits: { fileSize: 20 * 1024 * 1024 } });

const SCRIPTS_DIR = path.join(__dirname, '../scripts');

function runScript(scriptPath, args, timeoutMs = 60_000) {
  return new Promise((resolve) => {
    const proc = spawn('python3', [scriptPath, ...args], { timeout: timeoutMs });
    let stdout = '', stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', () => {
      try { resolve(JSON.parse(stdout)); }
      catch { resolve({ error: stderr.slice(0, 300) || 'Script parse error' }); }
    });
    proc.on('error', err => resolve({ error: err.message }));
  });
}

// ── POST /api/v1/size-estimator/analyse ──────────────────────────────────────
router.post('/analyse', upload.single('image'), async (req, res, next) => {
  const tmpPath = req.file?.path;
  try {
    if (!req.file) return res.status(400).json({ message: 'image required' });

    // Step 1: YOLO detect reference object
    const yoloResult = await runScript(
      path.join(SCRIPTS_DIR, 'yolo_detect.py'),
      ['--mode', 'size', '--image', tmpPath]
    );

    if (yoloResult.error || !yoloResult.found) {
      return res.status(422).json({
        message: 'Could not detect reference object. Please ensure A4 paper is clearly visible.',
        detail: yoloResult.error,
      });
    }

    const refPixels = `${yoloResult.pixel_width || 100},${yoloResult.pixel_height || 141}`;

    // Step 2: miniCPM size estimation
    const sizeResult = await runScript(
      path.join(SCRIPTS_DIR, 'miniCPM_analyze.py'),
      ['--mode', 'size', '--image', tmpPath, '--ref_pixels', refPixels],
      120_000
    );

    if (sizeResult.error && !sizeResult.blouse_size) {
      return res.status(422).json({ message: 'Size estimation failed. Please try again.' });
    }

    // Map blouse size
    const bust = sizeResult.bust_cm || 0;
    let blouseSize = sizeResult.blouse_size || 'M';
    if (!sizeResult.blouse_size) {
      if (bust < 76)       blouseSize = 'XS';
      else if (bust < 82)  blouseSize = 'S';
      else if (bust < 88)  blouseSize = 'M';
      else if (bust < 94)  blouseSize = 'L';
      else if (bust < 100) blouseSize = 'XL';
      else                 blouseSize = 'XXL';
    }

    // Map saree length
    const height = sizeResult.height_cm || 0;
    let sareeLength = '6.3m';
    if (height >= 168) sareeLength = '6.9m';
    else if (height >= 160) sareeLength = '6.5m';

    const response = {
      blouseSize,
      sareeLength,
      confidence: sizeResult.confidence || 0,
      measurements: {
        bustCm:   sizeResult.bust_cm   || 0,
        waistCm:  sizeResult.waist_cm  || 0,
        hipCm:    sizeResult.hip_cm    || 0,
        heightCm: sizeResult.height_cm || 0,
      },
    };

    res.json(response);
  } catch (err) {
    next(err);
  } finally {
    if (tmpPath && fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  }
});

// ── POST /api/v1/size-estimator/save ─────────────────────────────────────────
router.post('/save', authMiddleware, async (req, res, next) => {
  try {
    const { sareeLength, blouseSize, measurements = {} } = req.body;
    if (!blouseSize) return res.status(400).json({ message: 'blouseSize required' });

    await SizeProfile.findOneAndUpdate(
      { userId: req.user._id },
      {
        userId:      req.user._id,
        blouseSize,
        sareeLength: sareeLength || '',
        bustCm:      measurements.bustCm  || 0,
        waistCm:     measurements.waistCm || 0,
        hipCm:       measurements.hipCm   || 0,
        heightCm:    measurements.heightCm || 0,
        updatedAt:   new Date(),
      },
      { upsert: true, new: true }
    );

    res.json({ saved: true });
  } catch (err) { next(err); }
});

// ── GET /api/v1/size-estimator/profile ───────────────────────────────────────
router.get('/profile', authMiddleware, async (req, res, next) => {
  try {
    const profile = await SizeProfile.findOne({ userId: req.user._id }).lean();
    if (!profile) return res.json(null);
    res.json({
      blouseSize:  profile.blouseSize,
      sareeLength: profile.sareeLength,
      confidence:  profile.confidence,
      measurements: {
        bustCm:   profile.bustCm,
        waistCm:  profile.waistCm,
        hipCm:    profile.hipCm,
        heightCm: profile.heightCm,
      },
    });
  } catch (err) { next(err); }
});

module.exports = router;
