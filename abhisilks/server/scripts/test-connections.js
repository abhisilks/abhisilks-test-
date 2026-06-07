#!/usr/bin/env node
// server/scripts/test-connections.js
// Tests every integration and reports status.
// Usage: node server/scripts/test-connections.js

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const mongoose = require('mongoose');

const TIMEOUT = 5000;

async function check(name, fn) {
  const start = Date.now();
  try {
    const notes = await fn();
    const ms    = Date.now() - start;
    return { name, ok: true,  latency: ms, notes: notes || '' };
  } catch (err) {
    const ms = Date.now() - start;
    return { name, ok: false, latency: ms, notes: err.message.slice(0, 80) };
  }
}

async function fetchJSON(url, timeout = TIMEOUT) {
  const { default: fetch } = await import('node-fetch').catch(() => ({ default: global.fetch }));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { signal: controller.signal });
    return await res.json().catch(() => ({}));
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const results = [];

  // MongoDB
  results.push(await check('MongoDB', async () => {
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI not set');
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: TIMEOUT });
    await mongoose.connection.db.admin().ping();
    await mongoose.disconnect();
    return '';
  }));

  // ollama
  results.push(await check('ollama', async () => {
    const url = process.env.OLLAMA_URL || 'http://localhost:11434';
    const data = await fetchJSON(`${url}/api/tags`);
    const models = (data.models || []).map(m => m.name).join(', ');
    return models ? `Models: ${models.slice(0, 60)}` : 'No models pulled yet';
  }));

  // agentmemory
  results.push(await check('agentmemory', async () => {
    const url = process.env.AGENTMEMORY_URL || 'http://localhost:3333';
    await fetchJSON(`${url}/health`);
    return '';
  }));

  // onyx
  results.push(await check('onyx', async () => {
    const url = process.env.ONYX_URL || 'http://localhost:3000';
    await fetchJSON(`${url}/api/health`);
    return '';
  }));

  // n8n
  results.push(await check('n8n', async () => {
    const url = process.env.N8N_URL || 'http://localhost:5678';
    await fetchJSON(`${url}/healthz`);
    return '';
  }));

  // SD-Forge
  results.push(await check('SD-Forge', async () => {
    const url = process.env.SD_FORGE_URL || 'http://localhost:7860';
    await fetchJSON(`${url}/sdapi/v1/progress`);
    return 'GPU image generation ready';
  }));

  // voicebox
  results.push(await check('voicebox', async () => {
    const url = process.env.VOICEBOX_URL || 'http://localhost:9001';
    await fetchJSON(`${url}/health`);
    return '';
  }));

  // ArcReel
  results.push(await check('ArcReel', async () => {
    const url = process.env.ARCREEL_URL || 'http://localhost:9002';
    await fetchJSON(`${url}/health`);
    return '';
  }));

  // Automaton
  results.push(await check('Automaton', async () => {
    const url = process.env.AUTOMATON_CONTROL_URL || 'http://localhost:4000';
    await fetchJSON(`${url}/health`);
    return '';
  }));

  // Redis (optional)
  if (process.env.REDIS_URL) {
    results.push(await check('Redis', async () => {
      const { createClient } = require('redis');
      const client = createClient({ url: process.env.REDIS_URL });
      await client.connect();
      await client.ping();
      await client.disconnect();
      return '';
    }));
  }

  // Print table
  console.log('\n  AbhiSilks — Connection Test Report');
  console.log('  ' + '─'.repeat(70));
  console.log(`  ${'Service'.padEnd(14)} ${'Status'.padEnd(12)} ${'Latency'.padEnd(10)} Notes`);
  console.log('  ' + '─'.repeat(70));

  for (const r of results) {
    const icon    = r.ok ? '✅' : '❌';
    const status  = r.ok ? 'Connected' : 'Offline';
    const latency = r.ok ? `${r.latency}ms` : '—';
    const notes   = r.notes || (r.ok ? '' : 'Check logs / start service');
    console.log(`  ${icon} ${r.name.padEnd(12)} ${status.padEnd(12)} ${latency.padEnd(10)} ${notes}`);
  }

  console.log('  ' + '─'.repeat(70));

  const passed = results.filter(r => r.ok).length;
  const total  = results.length;
  console.log(`\n  ${passed}/${total} services reachable\n`);

  if (passed < total) {
    console.log('  Offline services — start commands:');
    results.filter(r => !r.ok).forEach(r => {
      const hints = {
        ollama:      '  ollama serve',
        agentmemory: '  cd repos/agentmemory && npm start',
        onyx:        '  cd repos/onyx && docker compose -f docker-compose.abhisilks.yml up -d',
        n8n:         '  cd repos/n8n && docker compose -f docker-compose.abhisilks.yml up -d',
        'SD-Forge':  '  cd repos/stable-diffusion-webui && python launch.py --api --port 7860',
        voicebox:    '  cd repos/voicebox && uvicorn main:app --port 9001',
        ArcReel:     '  cd repos/ArcReel && uvicorn main:app --port 9002',
        Automaton:   '  cd repos/automaton && npx tsx src/index.ts',
        Redis:       '  redis-server',
      };
      console.log(`  ${r.name}: ${hints[r.name] || 'see DEPLOYMENT.md'}`);
    });
    console.log('');
  }
}

main().catch(err => {
  console.error('Script error:', err.message);
  process.exit(1);
});
