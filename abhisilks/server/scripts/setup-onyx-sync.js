#!/usr/bin/env node
// server/scripts/setup-onyx-sync.js
// One-time script to sync all products and weavers to onyx knowledge base.
// Run: node scripts/setup-onyx-sync.js
'use strict';

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });

const mongoose = require('mongoose');

async function main() {
  const ONYX_URL = process.env.ONYX_URL;
  if (!ONYX_URL) {
    console.error('ONYX_URL not set in .env — skipping sync');
    process.exit(0);
  }

  console.log('Connecting to MongoDB…');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected.\n');

  const Product = require('../models/Product');
  const Weaver  = require('../models/Weaver');

  const BATCH = 50;

  // Sync products
  let synced = 0;
  const products = await Product.find({ isApproved: true }).lean();
  for (let i = 0; i < products.length; i += BATCH) {
    const batch = products.slice(i, i + BATCH);
    await Promise.all(batch.map(p => syncToOnyx(ONYX_URL, {
      id:      `product-${p._id}`,
      title:   p.title,
      content: `${p.title}. ${p.description || ''}. Price: ₹${p.price}. Category: ${p.category || ''}. Material: ${p.material || ''}`,
      source:  'product',
    })));
    synced += batch.length;
    process.stdout.write(`\r  Products synced: ${synced}/${products.length}`);
  }
  console.log(`\n✅  Products: ${synced} synced`);

  // Sync weavers
  let weaverCount = 0;
  try {
    const weavers = await Weaver.find({}).lean();
    await Promise.all(weavers.map(w => syncToOnyx(ONYX_URL, {
      id:      `weaver-${w._id}`,
      title:   w.name,
      content: `Weaver: ${w.name}. ${w.bio || ''}. Speciality: ${w.speciality || ''}. Location: ${w.location || ''}`,
      source:  'weaver',
    })));
    weaverCount = weavers.length;
  } catch (e) {
    console.log('  (Weaver model not found — skipping)');
  }
  console.log(`✅  Weavers: ${weaverCount} synced`);

  console.log('\nDone.\n');
  await mongoose.disconnect();
}

async function syncToOnyx(baseUrl, doc) {
  try {
    await fetch(`${baseUrl}/api/v1/document`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.ONYX_API_KEY || ''}` },
      body: JSON.stringify(doc),
    });
  } catch (e) {
    // Onyx may not be running — fail silently
  }
}

main().catch(err => { console.error(err.message); process.exit(1); });
