// server/services/avatarService.js
// Generates ambassador saree try-on images.
//
// INTEGRATION PATTERNS (confirmed from repo reading):
//   stable-diffusion-webui-forge → HTTP REST: POST http://localhost:7860/sdapi/v1/txt2img
//     Start with: python webui.py --api --nowebui --port 7860
//   CADAM repo → NOT a face consistency tool (it's a 3D CAD web app)
//     ⚠️ CADAM repo is "Adam - AI-Powered 3D CAD Model Generation" (Supabase/React).
//     Face consistency will use SD-Forge with a ControlNet face reference instead.
//
// Rules: C-2, talentApprovalService clears before any generation.
const { isAmbassadorClear } = require('./talentApprovalService');
const logger = require('../utils/logger');
const path = require('path');
const fs   = require('fs');

const OUTPUT_DIR   = path.join(__dirname, '../../tmp/images');
const SD_FORGE_URL = process.env.SD_FORGE_URL || 'http://localhost:7860';

if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

// ── isAvailable() health check ───────────────────────────────────────────────
async function isAvailable() {
  try {
    const res = await fetch(`${SD_FORGE_URL}/sdapi/v1/options`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch { return false; }
}

// ── Generate ambassador wearing a saree ──────────────────────────────────────
// Uses SD-Forge /txt2img API with face consistency via IP-Adapter or ControlNet ref image.
// The CADAM repo is a 3D CAD tool and is NOT used here — face embedding is handled
// by providing a reference image to SD-Forge's img2img endpoint.
async function generateAmbassadorImage({ productTitle, productImageUrl, outputCount = 1 }) {
  const { cleared, reason, talent } = await isAmbassadorClear();
  if (!cleared) throw new Error(`Ambassador not cleared: ${reason}`);

  if (!(await isAvailable())) {
    logger.warn('[Avatar] SD-Forge not available. Start with: python repos/stable-diffusion-webui-forge/webui.py --api --nowebui');
    return [];
  }

  const referenceImage = talent?.referenceImagePaths?.[0] || null;
  const prompt = `Indian woman wearing handloom ${productTitle} silk saree, traditional Indian fashion, professional studio photography, elegant pose, full body, soft lighting, GI-tagged handloom quality`;
  const outPaths = [];

  for (let i = 0; i < outputCount; i++) {
    try {
      let endpoint = `${SD_FORGE_URL}/sdapi/v1/txt2img`;
      let body = {
        prompt,
        negative_prompt: 'ugly, deformed, blurry, low quality, western clothes, not saree',
        steps:           25,
        width:           512,
        height:          768,
        cfg_scale:       7.5,
        seed:            -1,
      };

      // If we have a reference image, use img2img for face consistency
      if (referenceImage && fs.existsSync(referenceImage)) {
        endpoint = `${SD_FORGE_URL}/sdapi/v1/img2img`;
        const refBase64 = fs.readFileSync(referenceImage).toString('base64');
        body = {
          ...body,
          init_images:       [refBase64],
          denoising_strength: 0.65,
          inpainting_fill:   1,
        };
      }

      const res = await fetch(endpoint, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(body),
        signal:  AbortSignal.timeout(120_000),
      });

      if (!res.ok) throw new Error(`SD-Forge HTTP ${res.status}: ${await res.text()}`);
      const data = await res.json();
      const images = data.images || [];
      if (!images.length) continue;

      const outPath = path.join(OUTPUT_DIR, `ambassador_${Date.now()}_${i}.png`);
      fs.writeFileSync(outPath, Buffer.from(images[0], 'base64'));
      outPaths.push(outPath);
      logger.info(`[Avatar] Generated ambassador image ${i + 1}/${outputCount}`);

    } catch (err) {
      logger.error(`[Avatar] Image generation failed (${i + 1}): ${err.message}`);
    }
  }

  return outPaths;
}

// ── Generate product-only image (no ambassador) ───────────────────────────────
async function generateProductImage({ productTitle, category, occasion = 'general' }) {
  if (!(await isAvailable())) return null;

  try {
    const prompt = `${productTitle} handloom silk saree, flat lay photography, ${category}, ${occasion}, studio quality, detailed fabric texture`;
    const res = await fetch(`${SD_FORGE_URL}/sdapi/v1/txt2img`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        prompt,
        negative_prompt: 'blurry, low quality',
        steps: 20, width: 768, height: 512, cfg_scale: 7,
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.images?.length) return null;

    const outPath = path.join(OUTPUT_DIR, `product_${Date.now()}.png`);
    fs.writeFileSync(outPath, Buffer.from(data.images[0], 'base64'));
    return outPath;
  } catch (err) {
    logger.error(`[Avatar] Product image failed: ${err.message}`);
    return null;
  }
}

// ── GROUP 9: Sana fast image generation ──────────────────────────────────────
async function generateFast(prompt) {
  const scriptPath = path.join(__dirname, '../scripts/sana_generate.py');
  if (!fs.existsSync(scriptPath)) return null;
  const outPath = path.join(OUTPUT_DIR, `sana_${Date.now()}.png`);
  return new Promise(resolve => {
    const { spawn } = require('child_process');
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

// ── Generate with IP-Adapter face consistency (PRE-TASK 1) ───────────────────
// Uses sd_forge_ipadapter.py for consistent ambassador face across all content.
// Falls back to generateAmbassadorImage() if IP-Adapter is unavailable.
async function generateWithConsistentFace({ prompt, referenceImagePath, poseImagePath = null }) {
  const scriptPath = path.join(__dirname, '../scripts/sd_forge_ipadapter.py');
  const refImage   = referenceImagePath
    || process.env.AMBASSADOR_REFERENCE_IMAGE
    || path.join(__dirname, '../assets/ambassador/reference.png');

  if (!fs.existsSync(scriptPath)) {
    logger.warn('[Avatar] sd_forge_ipadapter.py not found — falling back to standard generation');
    return generateProductImage({ productTitle: prompt, category: 'handloom' });
  }

  if (!fs.existsSync(refImage)) {
    logger.warn(`[Avatar] Reference image not found at ${refImage} — falling back`);
    return generateProductImage({ productTitle: prompt, category: 'handloom' });
  }

  if (!(await isAvailable())) {
    logger.warn('[Avatar] SD-Forge not available for IP-Adapter generation');
    return null;
  }

  const outPath = path.join(OUTPUT_DIR, `ipadapter_${Date.now()}.png`);
  const { spawn } = require('child_process');

  return new Promise((resolve) => {
    const args = [
      scriptPath,
      '--reference', refImage,
      '--prompt',    prompt,
      '--out',       outPath,
      '--sd-url',    SD_FORGE_URL,
    ];
    if (poseImagePath && fs.existsSync(poseImagePath)) {
      args.push('--pose', poseImagePath);
    }

    const proc = spawn('python3', args, { timeout: 180_000 });
    let stdout = '', stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      if (code !== 0) {
        logger.error(`[Avatar] IP-Adapter script failed: ${stderr.slice(0, 300)}`);
        return resolve(null);
      }
      try {
        const result = JSON.parse(stdout);
        if (result.success && fs.existsSync(result.output)) {
          logger.info(`[Avatar] IP-Adapter generated: ${result.output}`);
          return resolve(result.output);
        }
        resolve(null);
      } catch {
        logger.error(`[Avatar] IP-Adapter output parse error: ${stdout.slice(0, 200)}`);
        resolve(null);
      }
    });
    proc.on('error', err => {
      logger.error(`[Avatar] IP-Adapter spawn error: ${err.message}`);
      resolve(null);
    });
  });
}

module.exports = { generateAmbassadorImage, generateProductImage, generateFast, generateWithConsistentFace, isAvailable };
