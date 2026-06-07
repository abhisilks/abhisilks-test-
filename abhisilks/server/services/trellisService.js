// server/services/trellisService.js
// GROUP 9 — TRELLIS.2: 3D mesh generation from product images.
// Used in tryOnController for 3D saree mesh.
'use strict';

const logger = require('../utils/logger');
const { spawn } = require('child_process');
const path = require('path');
const fs   = require('fs');

const SCRIPTS_DIR = path.join(__dirname, '../scripts');
const OUTPUT_DIR  = path.join(__dirname, '../../tmp/meshes');

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

async function isAvailable() {
  return new Promise(resolve => {
    const p = spawn('python3', ['-c', 'import trellis; print("ok")'], { timeout: 5000 });
    p.on('close', code => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

async function generate3DMesh(imageUrl) {
  const scriptPath = path.join(SCRIPTS_DIR, 'trellis_generate.py');
  if (!fs.existsSync(scriptPath)) {
    logger.warn('[Trellis] trellis_generate.py not found');
    return null;
  }

  const outPath = path.join(OUTPUT_DIR, `mesh_${Date.now()}.glb`);

  return new Promise(resolve => {
    const proc = spawn('python3', [scriptPath, '--image', imageUrl, '--out', outPath], {
      timeout: 300_000,
      env: { ...process.env },
    });
    let stdout = '', stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      if (code !== 0 || !fs.existsSync(outPath)) {
        logger.warn(`[Trellis] Generation failed: ${stderr.slice(0, 200)}`);
        return resolve(null);
      }
      logger.info(`[Trellis] 3D mesh generated: ${outPath}`);
      resolve(outPath);
    });
    proc.on('error', () => resolve(null));
  });
}

module.exports = { isAvailable, generate3DMesh };
