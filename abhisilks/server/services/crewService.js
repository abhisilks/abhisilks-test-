// server/services/crewService.js
// GROUP 6 — crewAI multi-agent workflows via Python subprocess.
// Scripts live in server/scripts/crews/.
// Falls back gracefully if Python deps not installed.
'use strict';

const logger = require('../utils/logger');
const { spawn } = require('child_process');
const path = require('path');
const fs   = require('fs');

const CREWS_DIR = path.join(__dirname, '../scripts/crews');

// ── isAvailable() ─────────────────────────────────────────────────────────────
async function isAvailable() {
  return new Promise(resolve => {
    const p = spawn('python3', ['-c', 'import crewai; print("ok")'], { timeout: 5000 });
    p.on('close', code => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

// ── Run a named crew ──────────────────────────────────────────────────────────
async function runCrew(crewName, inputs, timeoutMs = 120_000) {
  const scriptPath = path.join(CREWS_DIR, `${crewName}.py`);
  if (!fs.existsSync(scriptPath)) {
    logger.warn(`[Crew] Script not found: ${scriptPath}`);
    return { success: false, error: 'crew_script_not_found', crewName };
  }

  return new Promise(resolve => {
    const proc = spawn('python3', [scriptPath, JSON.stringify(inputs)], {
      timeout: timeoutMs,
      env: { ...process.env },
    });
    let stdout = '', stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });
    proc.on('close', code => {
      if (code !== 0) {
        logger.error(`[Crew] ${crewName} exited ${code}: ${stderr.slice(0, 300)}`);
        return resolve({ success: false, error: stderr.slice(0, 200), crewName });
      }
      try {
        const result = JSON.parse(stdout);
        logger.info(`[Crew] ${crewName} completed`);
        return resolve({ success: true, ...result });
      } catch {
        logger.warn(`[Crew] ${crewName} non-JSON output: ${stdout.slice(0, 200)}`);
        return resolve({ success: true, output: stdout, crewName });
      }
    });
    proc.on('error', err => {
      logger.error(`[Crew] ${crewName} spawn error: ${err.message}`);
      resolve({ success: false, error: err.message, crewName });
    });
  });
}

// ── Complaint resolution crew ─────────────────────────────────────────────────
async function resolveComplaint(complaint, orderId, customerId) {
  return runCrew('complaint_crew', { complaint, orderId, customerId });
}

// ── Fraud investigation crew ──────────────────────────────────────────────────
async function investigateFraud(videoUrl, orderId, fraudScore) {
  return runCrew('fraud_investigation_crew', { videoUrl, orderId, fraudScore }, 180_000);
}

// ── Content creation crew ─────────────────────────────────────────────────────
async function createContent(productId, weaverId, platform) {
  return runCrew('content_crew', { productId, weaverId, platform }, 180_000);
}

module.exports = { isAvailable, runCrew, resolveComplaint, investigateFraud, createContent };
