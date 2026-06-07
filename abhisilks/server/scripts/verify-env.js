#!/usr/bin/env node
// server/scripts/verify-env.js
// Checks required env vars and reports status.
// Run: node scripts/verify-env.js
// Exits with code 1 if any CRITICAL vars are missing.
'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const CRITICAL = [
  'MONGODB_URI',
  'JWT_SECRET',
  'RAZORPAY_KEY_ID',
  'RAZORPAY_KEY_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];

const IMPORTANT = [
  'ANTHROPIC_API_KEY',
  'WHATSAPP_ACCESS_TOKEN',
  'RESEND_API_KEY',
  'AUTOMATON_ALERT_SECRET',
  'WEBHOOK_VERIFY_TOKEN',
  'OWNER_EMAIL',
  'FATHER_EMAIL',
  'MOTHER_EMAIL',
];

const OPTIONAL = [
  'REDIS_URL',
  'FIREBASE_PROJECT_ID',
  'INSTAGRAM_ACCESS_TOKEN',
  'YOUTUBE_API_KEY',
  'FACEBOOK_PAGE_ACCESS_TOKEN',
  'N8N_URL',
  'ONYX_URL',
  'OLLAMA_URL',
  'MSG91_AUTH_KEY',
  'DELHIVERY_API_KEY',
  'SENTRY_DSN',
];

function check(vars) {
  const missing = vars.filter(v => !process.env[v]);
  const set     = vars.filter(v =>  process.env[v]);
  return { missing, set };
}

const critical  = check(CRITICAL);
const important = check(IMPORTANT);
const optional  = check(OPTIONAL);

console.log('\n=== AbhiSilks Environment Check ===\n');

if (critical.missing.length === 0) {
  console.log(`✅  CRITICAL: all ${CRITICAL.length} vars set`);
} else {
  console.log(`❌  CRITICAL: ${critical.set.length}/${CRITICAL.length} set`);
  critical.missing.forEach(v => console.log(`    ✗ ${v}`));
}

console.log(`⚠️   IMPORTANT: ${important.set.length}/${IMPORTANT.length} set`);
if (important.missing.length > 0) {
  important.missing.forEach(v => console.log(`    - ${v}`));
}

// Hint: at least one inference backend
if (!process.env.ANTHROPIC_API_KEY && !process.env.OLLAMA_URL) {
  console.log('\n    ⚠️  Neither ANTHROPIC_API_KEY nor OLLAMA_URL is set.');
  console.log('       AI agent will not reply to customers.');
}

console.log(`ℹ️   OPTIONAL:  ${optional.set.length}/${OPTIONAL.length} set`);

console.log('');

if (critical.missing.length > 0) {
  console.error(`FATAL: ${critical.missing.length} critical env var(s) missing. Fix before starting.\n`);
  process.exit(1);
}

process.exit(0);
