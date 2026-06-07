// server/services/hivemindService.js
'use strict';
const logger = require('../utils/logger');

async function isAvailable() {
  if (!process.env.HIVEMIND_ENABLED || process.env.HIVEMIND_ENABLED === 'false') return false;
  try {
    const { execSync } = require('child_process');
    execSync('python3 -c "import hivemind"', { timeout: 3000 });
    return true;
  } catch { return false; }
}

async function distributeTraining(modelPath, dataPath) {
  if (!(await isAvailable())) {
    return { available: false, reason: 'HIVEMIND_ENABLED=false or hivemind not installed' };
  }
  try {
    const { spawn } = require('child_process');
    const path = require('path');
    return new Promise(resolve => {
      const proc = spawn('python3', ['-c', `
import hivemind, json, sys
dht = hivemind.DHT(start=True)
print(json.dumps({"jobId": str(dht.peer_id), "status": "started"}))
`], { timeout: 30_000 });
      let out = '';
      proc.stdout.on('data', d => { out += d.toString(); });
      proc.on('close', () => {
        try { resolve(JSON.parse(out)); }
        catch { resolve({ jobId: null, status: 'error' }); }
      });
      proc.on('error', () => resolve({ available: false }));
    });
  } catch (err) {
    logger.error(`[Hivemind] distributeTraining error: ${err.message}`);
    return { available: false, error: err.message };
  }
}

module.exports = { isAvailable, distributeTraining };
