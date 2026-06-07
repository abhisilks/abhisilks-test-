#!/usr/bin/env node
// server/scripts/setup-n8n-workflows.js
// Imports all n8n workflow JSONs into a running n8n instance.
// Run: node scripts/setup-n8n-workflows.js
'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const fs   = require('fs');
const path = require('path');

async function main() {
  const N8N_URL = process.env.N8N_URL;
  const N8N_KEY = process.env.N8N_API_KEY;

  if (!N8N_URL) {
    console.error('N8N_URL not set — skipping workflow import');
    process.exit(0);
  }

  const workflowDir = path.join(__dirname, '../../repos/n8n/workflows');
  if (!fs.existsSync(workflowDir)) {
    console.log(`Workflow directory not found: ${workflowDir}`);
    console.log('Expected workflow JSON files in repos/n8n/workflows/');
    process.exit(0);
  }

  const files = fs.readdirSync(workflowDir).filter(f => f.endsWith('.json'));
  if (files.length === 0) {
    console.log('No workflow JSON files found.');
    process.exit(0);
  }

  console.log(`Found ${files.length} workflow(s). Importing…\n`);
  let imported = 0;

  for (const file of files) {
    try {
      const workflow = JSON.parse(fs.readFileSync(path.join(workflowDir, file), 'utf8'));
      const res = await fetch(`${N8N_URL}/api/v1/workflows`, {
        method:  'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(N8N_KEY ? { 'X-N8N-API-KEY': N8N_KEY } : {}),
        },
        body: JSON.stringify(workflow),
      });
      if (res.ok) {
        imported++;
        console.log(`  ✅  ${file}`);
      } else {
        const err = await res.text();
        console.log(`  ❌  ${file}: ${err.slice(0, 80)}`);
      }
    } catch (e) {
      console.log(`  ❌  ${file}: ${e.message}`);
    }
  }

  console.log(`\nDone. ${imported}/${files.length} workflows imported.\n`);
}

main().catch(err => { console.error(err.message); process.exit(1); });
