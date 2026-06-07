// server/seeds/seedWeavers.js
// Run: node server/seeds/seedWeavers.js
// Seeds sample weavers into MongoDB for testing the media pipeline
require('dotenv').config();
const mongoose = require('mongoose');
const Weaver   = require('../models/Weaver');

const SAMPLE_WEAVERS = [
  {
    name:          'Ramaiah Garu',
    phone:         '9876543210',
    whatsapp:      '9876543210',
    village:       'Pochampally',
    district:      'Nalgonda',
    state:         'Telangana',
    pincode:       '508284',
    specialty:     ['Pochampally Ikat', 'Tie-dye'],
    story:         'Ramaiah Garu has been weaving Pochampally Ikat for over 35 years, carrying forward a tradition passed down by his grandfather. Each saree takes 3-5 days of meticulous tie-dye and weaving.',
    avgDispatchDays: 4,
    isActive:      true,
  },
  {
    name:          'Meenakshi Devi',
    phone:         '8765432109',
    whatsapp:      '8765432109',
    village:       'Kanchipuram',
    district:      'Kanchipuram',
    state:         'Tamil Nadu',
    pincode:       '631501',
    specialty:     ['Kanjivaram Silk', 'Temple Border'],
    story:         'Meenakshi Devi is one of the few master weavers who still creates traditional temple-border Kanjivaram sarees using pure mulberry silk and real zari. Her sarees are known for their vibrant contrast borders.',
    avgDispatchDays: 5,
    isActive:      true,
  },
  {
    name:          'Suresh Kumar',
    phone:         '7654321098',
    whatsapp:      '7654321098',
    village:       'Varanasi',
    district:      'Varanasi',
    state:         'Uttar Pradesh',
    pincode:       '221001',
    specialty:     ['Banarasi Silk', 'Brocade', 'Tanchoi'],
    story:         'Suresh Kumar\'s family has been weaving Banarasi brocades for four generations on the ghats of Varanasi. His intricate mughal motif weaves take up to two weeks to complete on a traditional pit loom.',
    avgDispatchDays: 6,
    isActive:      true,
  },
];

async function seed() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const existing = await Weaver.countDocuments();
    if (existing > 0) {
      console.log(`⚠️  ${existing} weavers already exist. Skipping seed.`);
      process.exit(0);
    }

    const inserted = await Weaver.insertMany(SAMPLE_WEAVERS);
    console.log(`✅ Seeded ${inserted.length} weavers successfully`);
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
}

seed();
