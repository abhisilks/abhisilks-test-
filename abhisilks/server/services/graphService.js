// server/services/graphService.js
// GROUP 6 — langgraph state machine workflows via Python subprocess.
// Handles complex multi-step processes like return processing.
'use strict';

const logger = require('../utils/logger');
const { spawn } = require('child_process');
const path = require('path');
const fs   = require('fs');

const GRAPHS_DIR = path.join(__dirname, '../scripts/graphs');

// ── isAvailable() ─────────────────────────────────────────────────────────────
async function isAvailable() {
  return new Promise(resolve => {
    const p = spawn('python3', ['-c', 'import langgraph; print("ok")'], { timeout: 5000 });
    p.on('close', code => resolve(code === 0));
    p.on('error', () => resolve(false));
  });
}

// ── Run a named graph ─────────────────────────────────────────────────────────
async function runGraph(graphName, inputs, timeoutMs = 300_000) {
  const scriptPath = path.join(GRAPHS_DIR, `${graphName}.py`);
  if (!fs.existsSync(scriptPath)) {
    logger.warn(`[Graph] Script not found: ${scriptPath}`);
    return { success: false, error: 'graph_script_not_found', graphName };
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
        logger.error(`[Graph] ${graphName} exited ${code}: ${stderr.slice(0, 300)}`);
        return resolve({ success: false, error: stderr.slice(0, 200) });
      }
      try {
        return resolve({ success: true, ...JSON.parse(stdout) });
      } catch {
        return resolve({ success: true, output: stdout });
      }
    });
    proc.on('error', err => {
      resolve({ success: false, error: err.message });
    });
  });
}

// ── Return processing state machine ──────────────────────────────────────────
async function processReturn(returnRequest) {
  return runGraph('return_processing', { returnRequest: returnRequest._id?.toString() || returnRequest });
}

module.exports = { isAvailable, runGraph, processReturn };
