#!/usr/bin/env node
// server/scripts/init-admin-users.js
// One-time script to create owner / father / mother accounts in MongoDB.
// Usage: node server/scripts/init-admin-users.js
//
// Reads OWNER_EMAIL, FATHER_EMAIL, MOTHER_EMAIL from .env
// Does NOT overwrite existing accounts.
// Prints temporary passwords — user must change on first login.

require('dns').setServers(['8.8.8.8', '8.8.4.4']);
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const crypto   = require('crypto');

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('❌ MONGODB_URI not set in .env');
  process.exit(1);
}

const accounts = [
  { email: process.env.OWNER_EMAIL,  adminRole: 'owner',  name: 'Owner'  },
  { email: process.env.FATHER_EMAIL, adminRole: 'father', name: 'Father' },
  { email: process.env.MOTHER_EMAIL, adminRole: 'mother', name: 'Mother' },
].filter(a => a.email);

if (accounts.length === 0) {
  console.error('❌ No admin emails set. Add OWNER_EMAIL, FATHER_EMAIL, MOTHER_EMAIL to .env');
  process.exit(1);
}

async function run() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB\n');

  const User = require('../models/User');

  for (const account of accounts) {
    const existing = await User.findOne({ email: account.email });
    if (existing) {
      console.log(`⏭  Skipped: ${account.adminRole} (${account.email}) — already exists`);
      continue;
    }

    const tempPassword = crypto.randomBytes(6).toString('hex'); // 12 hex chars
    const bcrypt = require('bcryptjs');
    const hash   = await bcrypt.hash(tempPassword, 10);

    await User.create({
      name:      account.name,
      email:     account.email,
      password:  hash,
      role:      'admin',
      adminRole: account.adminRole,
      isVerified:true,
    });

    console.log(`✅ Created: ${account.adminRole} (${account.email})`);
    console.log(`   Temp password: ${tempPassword}  ← change this on first login\n`);
  }

  await mongoose.disconnect();
  console.log('Done. Change all passwords on first login.');
}

run().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
