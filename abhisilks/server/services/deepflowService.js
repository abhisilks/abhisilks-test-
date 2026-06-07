// server/services/deepflowService.js
'use strict';
const logger = require('../utils/logger');

function isAvailable() {
  return !!process.env.DEEPFLOW_AGENT_URL;
}

async function getNetworkStats() {
  if (!isAvailable()) return { available: false };
  try {
    const url = process.env.DEEPFLOW_AGENT_URL || 'http://localhost:20035';
    const res = await fetch(`${url}/api/v1/stats`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return { available: false };
    const data = await res.json();
    return {
      requestsPerMin: data.requests_per_min || 0,
      errorRate:      data.error_rate       || 0,
      latencyP99:     data.latency_p99      || 0,
    };
  } catch (err) {
    logger.warn(`[DeepFlow] getNetworkStats error: ${err.message}`);
    return { available: false };
  }
}

module.exports = { isAvailable, getNetworkStats };
