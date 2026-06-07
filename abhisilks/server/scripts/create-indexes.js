// server/scripts/create-indexes.js
// Run once after deployment: node server/scripts/create-indexes.js
// Safe to run multiple times — createIndex is idempotent.
'use strict';

require('dns').setServers(['8.8.8.8', '8.8.4.4']);
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');

const indexes = [
  // Orders — most queried collection
  { collection: 'orders', index: { userId: 1, createdAt: -1 } },
  { collection: 'orders', index: { status: 1, createdAt: -1 } },
  { collection: 'orders', index: { orderNumber: 1 }, options: { unique: true, sparse: true } },

  // Products
  { collection: 'products', index: { category: 1, isActive: 1 } },
  { collection: 'products', index: { name: 'text', description: 'text' } },

  // Users
  { collection: 'users', index: { email: 1 }, options: { unique: true } },
  { collection: 'users', index: { adminRole: 1 } },

  // AgentApproval
  { collection: 'agentapprovals', index: { status: 1, createdAt: -1 } },
  { collection: 'agentapprovals', index: { type: 1, status: 1 } },

  // AutomatonAlert
  { collection: 'automatonalerts', index: { read: 1, createdAt: -1 } },
  { collection: 'automatonalerts', index: { severity: 1, channel: 1 } },

  // EscrowTransaction
  { collection: 'escrowtransactions', index: { status: 1, releaseEligibleAt: 1 } },
  { collection: 'escrowtransactions', index: { orderId: 1 } },

  // AgentMemory / conversations
  { collection: 'agentmemories', index: { customerId: 1, createdAt: -1 } },

  // WalletLedger
  { collection: 'walletledgers', index: { owner: 1 } },

  // CustomerNotification
  { collection: 'customernotifications', index: { userId: 1, read: 1 } },
  { collection: 'customernotifications', index: { userId: 1, createdAt: -1 } },

  // SearchLog
  { collection: 'searchlogs', index: { timestamp: -1 } },

  // AnalyticsEvent
  { collection: 'analyticsevents', index: { event: 1, timestamp: -1 } },
  { collection: 'analyticsevents', index: { userId: 1, timestamp: -1 } },
];

async function run() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/abhisilks');
  console.log('Connected to MongoDB\n');

  let ok = 0;
  let fail = 0;

  for (const { collection, index, options = {} } of indexes) {
    try {
      await mongoose.connection.db.collection(collection).createIndex(index, options);
      console.log(`✅  ${collection} — ${JSON.stringify(index)}`);
      ok++;
    } catch (err) {
      console.error(`❌  ${collection} — ${JSON.stringify(index)}: ${err.message}`);
      fail++;
    }
  }

  console.log(`\nDone — ${ok} created, ${fail} failed`);
  await mongoose.disconnect();
}

run().catch(err => {
  console.error('Fatal:', err.message);
  process.exit(1);
});
