// server/routes/health.js
// GET /api/health         — public, lightweight liveness check
// GET /api/health/services — owner-only, full service health matrix
'use strict';

const router   = require('express').Router();
const mongoose = require('mongoose');
const path     = require('path');
const fs       = require('fs');
const { authMiddleware, adminMiddleware, requireOwner } = require('../middleware/auth');

// ── Public liveness ──────────────────────────────────────────────────────────
router.get('/', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Owner-only full health matrix ────────────────────────────────────────────
router.get('/services', authMiddleware, requireOwner, async (req, res) => {
  const checks = await Promise.all([
    checkHttp('voicebox',    process.env.VOICEBOX_URL    || 'http://localhost:9001',   '/health'),
    checkHttp('arcreel',     process.env.ARCREEL_URL     || 'http://localhost:9002',   '/health'),
    checkHttp('sdForge',     process.env.SD_FORGE_URL    || 'http://localhost:7860',   '/sdapi/v1/options'),
    checkHttp('deerflow',    process.env.DEERFLOW_URL    || 'http://localhost:8100',   '/health'),
    checkHttp('agentmemory', process.env.AGENTMEMORY_URL || 'http://localhost:3111',   '/health'),
    checkHttp('ollama',      process.env.OLLAMA_URL      || 'http://localhost:11434',  '/api/version'),
    checkHttp('onyx',        process.env.ONYX_URL        || 'http://localhost:8080',   '/api/health'),
    checkHttp('n8n',         process.env.N8N_URL         || 'http://localhost:5678',   '/healthz'),
    checkHttp('automaton',   process.env.AUTOMATON_CONTROL_URL || 'http://localhost:3000', '/health'),
  ]);

  // Build services object
  const services = {};
  for (const c of checks) {
    services[c.name] = { available: c.available, url: c.url, latencyMs: c.latencyMs };
  }

  // Script file checks
  const scriptsDir = path.join(__dirname, '../scripts');
  const scripts = {
    whisper:    checkScript(scriptsDir, 'whisper_transcribe.py'),
    piper:      checkScript(scriptsDir, 'piper_tts.py'),
    miniCPM:    checkScript(scriptsDir, 'miniCPM_analyze.py'),
    yolo:       checkScript(scriptsDir, 'yolo_detect.py'),
    browserUse: checkScript(scriptsDir, 'browser_use_scrape.py'),
    wan2:       checkScript(path.join(__dirname, '../../repos/Wan2.1'), 'generate.py'),
    ipAdapter:  checkScript(scriptsDir, 'sd_forge_ipadapter.py'),
  };

  // DB check
  const dbConnected = mongoose.connection.readyState === 1;

  // Determine overall status
  const criticalServices = ['sdForge', 'ollama'];
  const criticalDown = criticalServices.filter(s => !services[s]?.available);
  const anyDown = Object.values(services).filter(s => !s.available).length;

  let overall = 'healthy';
  if (criticalDown.length > 0 || !dbConnected) overall = 'critical';
  else if (anyDown > 3) overall = 'degraded';
  else if (anyDown > 0) overall = 'degraded';

  res.json({
    timestamp: new Date().toISOString(),
    services,
    scripts,
    database: { connected: dbConnected },
    overall,
  });
});

// ── Helpers ───────────────────────────────────────────────────────────────────
async function checkHttp(name, baseUrl, path) {
  const start = Date.now();
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      signal: AbortSignal.timeout(4000),
    });
    return { name, url: baseUrl, available: res.ok, latencyMs: Date.now() - start };
  } catch {
    return { name, url: baseUrl, available: false, latencyMs: Date.now() - start };
  }
}

function checkScript(dir, filename) {
  const fullPath = path.join(dir, filename);
  return { available: fs.existsSync(fullPath), path: fullPath };
}

module.exports = router;
