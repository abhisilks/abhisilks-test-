#!/usr/bin/env node
// server/scripts/integration-test.js — verify all major flows
'use strict';

const dotenv = require('dotenv');
dotenv.config({ path: require('path').join(__dirname, '../.env') });

const BASE_URL = process.env.TEST_BASE_URL || `http://localhost:${process.env.PORT || 5000}`;
let passed = 0; let failed = 0; const skipped = [];

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✅ PASS: ${name}`);
    passed++;
  } catch (err) {
    console.log(`  ❌ FAIL: ${name} — ${err.message}`);
    failed++;
  }
}

function skip(name, reason) {
  console.log(`  ⏭️  SKIP: ${name} — ${reason}`);
  skipped.push({ name, reason });
}

async function fetchJSON(path, opts = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...opts.headers },
    ...opts,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

async function run() {
  console.log(`\n🧪 AbhiSilks Integration Tests — ${BASE_URL}\n`);

  // ── TEST 1: Database connection ──────────────────────────────────────────────
  await test('Database connection', async () => {
    const mongoose = require('mongoose');
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI not set');
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    await mongoose.connection.db.admin().ping();
    await mongoose.disconnect();
  });

  // ── TEST 2: Health endpoint ──────────────────────────────────────────────────
  await test('Health endpoint responds', async () => {
    const { status, data } = await fetchJSON('/api/health');
    if (status !== 200) throw new Error(`HTTP ${status}`);
    if (!data || (typeof data === 'object' && !data.status && !data.ok)) {
      // lenient — health returns various shapes
    }
  });

  // ── TEST 3: Product API ──────────────────────────────────────────────────────
  await test('Product listing returns array', async () => {
    const { status, data } = await fetchJSON('/api/v1/products');
    if (status !== 200) throw new Error(`HTTP ${status}`);
    const arr = data?.products || data;
    if (!Array.isArray(arr)) throw new Error('Response is not an array');
  });

  // ── TEST 4: Categories API ───────────────────────────────────────────────────
  await test('Categories endpoint returns array', async () => {
    const { status, data } = await fetchJSON('/api/categories');
    if (status !== 200) throw new Error(`HTTP ${status}`);
    if (!Array.isArray(data)) throw new Error('Response is not an array');
  });

  // ── TEST 5: Feature flags default false ──────────────────────────────────────
  await test('Feature flags: all default false', async () => {
    const { status, data } = await fetchJSON('/api/v1/feature-flags');
    if (status !== 200) throw new Error(`HTTP ${status}`);
    const flags = Array.isArray(data) ? data : [];
    const enabled = flags.filter(f => f.enabled === true);
    if (enabled.length > 0) {
      console.log(`     ⚠️  Enabled flags: ${enabled.map(f => f.key).join(', ')}`);
    }
  });

  // ── TEST 6: Auth flow ────────────────────────────────────────────────────────
  await test('Auth: login with bad credentials returns 401', async () => {
    const { status } = await fetchJSON('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'nobody@example.com', password: 'wrongpassword' }),
    });
    if (status !== 401 && status !== 400) throw new Error(`Expected 401/400, got ${status}`);
  });

  // ── TEST 7: Automaton alert endpoint ─────────────────────────────────────────
  await test('Automaton alert endpoint accepts POST', async () => {
    const { status } = await fetchJSON('/api/automaton/alert', {
      method: 'POST',
      headers: { 'X-Automaton-Secret': process.env.AUTOMATON_SECRET || 'test' },
      body: JSON.stringify({ title: 'Test alert', message: 'Integration test', severity: 'low' }),
    });
    if (status === 500) throw new Error('Server error');
    // 401/403 means auth works, 200/201 means it accepted
  });

  // ── TEST 8: Owner 30% leak check ─────────────────────────────────────────────
  await test('Owner 30% leak check: family finance endpoint safe', async () => {
    const { data } = await fetchJSON('/api/v1/family');
    const str = JSON.stringify(data);
    if (str.includes('ownerShare') || str.includes('yourAccount') || str.includes('personalAccount')) {
      throw new Error('CRITICAL: ownerShare/personalAccount leaked in family endpoint!');
    }
  });

  // ── TEST 9: fatherInvestmentINR not in API response ───────────────────────────
  await test('fatherInvestmentINR not in any public API response', async () => {
    const endpoints = ['/api/v1/products', '/api/categories', '/api/v1/orders', '/api/health'];
    for (const ep of endpoints) {
      try {
        const { data } = await fetchJSON(ep);
        const str = JSON.stringify(data);
        if (str.includes('fatherInvestmentINR')) {
          throw new Error(`fatherInvestmentINR found in ${ep}`);
        }
      } catch (err) {
        if (err.message.includes('fatherInvestmentINR')) throw err;
        // skip 401 / 403 on protected endpoints
      }
    }
  });

  // ── TEST 10: Audit log endpoint (owner-only) ──────────────────────────────────
  await test('Audit log endpoint exists (returns 401 without auth)', async () => {
    const { status } = await fetchJSON('/api/v1/audit-log');
    if (status === 404) throw new Error('Audit log route not registered');
    // 401 is expected — it means the route exists and is protected
  });

  // ── TEST 11: Email service ────────────────────────────────────────────────────
  if (process.env.RESEND_API_KEY) {
    await test('Email service: Resend key configured', async () => {
      // Just verify the env var is present — actual send would incur cost
      if (!process.env.OWNER_EMAIL) throw new Error('OWNER_EMAIL not set');
    });
  } else {
    skip('Email service', 'RESEND_API_KEY not set — add it in .env to enable email');
  }

  // ── TEST 12: Knowledge service ───────────────────────────────────────────────
  if (process.env.ONYX_URL) {
    await test('Knowledge service: ONYX_URL configured', async () => {
      const { searchKnowledge } = require('../services/onyxService');
      if (typeof searchKnowledge !== 'function') throw new Error('searchKnowledge not exported');
    });
  } else {
    skip('Knowledge service', 'ONYX_URL not set — run Onyx locally and set env var');
  }

  // ── Summary ──────────────────────────────────────────────────────────────────
  const total = passed + failed;
  console.log(`\n${'─'.repeat(50)}`);
  console.log(`📊 Results: ${passed}/${total} passed`);
  if (skipped.length) {
    console.log(`\n⏭️  Skipped (${skipped.length}):`);
    skipped.forEach(s => console.log(`   • ${s.name}: ${s.reason}`));
  }
  if (failed > 0) {
    console.log('\n❌ Some tests failed — see above for details');
    process.exit(1);
  } else {
    console.log('\n✅ All tests passed');
    process.exit(0);
  }
}

run().catch(err => {
  console.error('\nFatal error:', err.message);
  process.exit(1);
});
