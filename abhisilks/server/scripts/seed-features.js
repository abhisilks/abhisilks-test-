// server/scripts/seed-features.js
// Seeds all 20 feature unlock definitions. Safe to run multiple times (upsert).
// Run: node server/scripts/seed-features.js
'use strict';

const features = [

  // ─── TEAM 1 — MARKETING (Phase 1) ─────────────────────────────────────────
  {
    featureName: 'caption_generation',
    team: 'marketing', phase: 1,
    displayName: 'AI Caption Writing',
    description: 'Auto-write product captions in English, Hindi, Telugu',
    whyItMatters: 'Multilingual captions reach 3x more customers',
    icon: '✍️',
    requirements: { minRevenue: 0, minCustomers: 0, minTurnover: 0 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (ollama)',
    autoUnlockEligible: true,
    dependsOn: [], requiredServices: ['ollama'],
  },
  {
    featureName: 'social_posting',
    team: 'marketing', phase: 1,
    displayName: 'Social Media Auto-Posting',
    description: 'Post approved content to Instagram YouTube Facebook via n8n',
    whyItMatters: 'Consistent posting grows followers and drives sales',
    icon: '📱',
    requirements: { minRevenue: 0, minCustomers: 0, minTurnover: 0 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (n8n self-hosted)',
    autoUnlockEligible: false,
    dependsOn: [], requiredServices: ['n8n', 'instagram_api'],
  },
  {
    featureName: 'weaver_stories',
    team: 'marketing', phase: 1,
    displayName: 'Weaver Story Content',
    description: 'Auto-generate authentic weaver stories for content',
    whyItMatters: 'Authenticity builds premium brand trust',
    icon: '🧵',
    requirements: { minRevenue: 0, minCustomers: 0, minTurnover: 0 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (deer-flow + ollama)',
    autoUnlockEligible: true,
    dependsOn: ['caption_generation'], requiredServices: ['ollama', 'deer_flow'],
  },
  {
    featureName: 'content_pipeline',
    team: 'marketing', phase: 1,
    displayName: 'Product Reel Generator',
    description: 'Auto-generate product reels when new product added',
    whyItMatters: 'Reels drive 80% of saree discovery on Instagram',
    icon: '🎬',
    requirements: { minRevenue: 5000, minCustomers: 10, minTurnover: 5000 },
    monthlyCost: 400, costType: 'wallet',
    infrastructure: 'Railway (ArcReel + voicebox)',
    autoUnlockEligible: false,
    dependsOn: ['caption_generation', 'social_posting'], requiredServices: ['arcreel', 'voicebox'],
  },
  {
    featureName: 'virtual_ambassador',
    team: 'marketing', phase: 1,
    displayName: 'Virtual Brand Ambassador',
    description: 'AI-generated ambassador wearing your sarees in every reel',
    whyItMatters: 'Professional model photos without photoshoot cost',
    icon: '👩',
    requirements: { minRevenue: 20000, minCustomers: 50, minTurnover: 20000 },
    monthlyCost: 0, costType: 'colab',
    infrastructure: 'Google Colab (SD-Forge + IP-Adapter)',
    autoUnlockEligible: false,
    dependsOn: ['content_pipeline'], requiredServices: ['sd_forge', 'ip_adapter', 'colab'],
  },

  // ─── TEAM 2 — CUSTOMER SERVICE (Phase 2) ──────────────────────────────────
  {
    featureName: 'whatsapp_agent',
    team: 'customer', phase: 2,
    displayName: 'WhatsApp Customer Agent',
    description: 'AI replies to customer WhatsApp messages instantly',
    whyItMatters: 'Instant replies increase conversion by 40%',
    icon: '💬',
    requirements: { minRevenue: 5000, minCustomers: 10, minTurnover: 10000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (ollama)',
    autoUnlockEligible: false,
    dependsOn: [], requiredServices: ['whatsapp_api', 'ollama'],
  },
  {
    featureName: 'knowledge_base',
    team: 'customer', phase: 2,
    displayName: 'Product Knowledge Base',
    description: 'Agent answers from verified product knowledge only',
    whyItMatters: 'Accurate answers reduce returns and complaints',
    icon: '📚',
    requirements: { minRevenue: 5000, minCustomers: 10, minTurnover: 10000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (onyx self-hosted)',
    autoUnlockEligible: true,
    dependsOn: ['whatsapp_agent'], requiredServices: ['onyx'],
  },
  {
    featureName: 'customer_memory',
    team: 'customer', phase: 2,
    displayName: 'Customer Memory',
    description: 'Agent remembers every customer conversation and preference',
    whyItMatters: 'Personalised service builds loyalty and repeat orders',
    icon: '🧠',
    requirements: { minRevenue: 10000, minCustomers: 25, minTurnover: 15000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (agentmemory)',
    autoUnlockEligible: true,
    dependsOn: ['whatsapp_agent'], requiredServices: ['agentmemory'],
  },
  {
    featureName: 'multilingual',
    team: 'customer', phase: 2,
    displayName: 'Multilingual Support',
    description: 'Auto-detect and reply in English, Hindi, Telugu',
    whyItMatters: 'Reach customers in their own language',
    icon: '🌐',
    requirements: { minRevenue: 25000, minCustomers: 50, minTurnover: 30000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (GLM-4 via ollama)',
    autoUnlockEligible: true,
    dependsOn: ['whatsapp_agent', 'knowledge_base'], requiredServices: ['ollama'],
  },
  {
    featureName: 'voice_calls',
    team: 'customer', phase: 2,
    displayName: 'Automated Voice Calls',
    description: 'Voice calls for delayed orders in moms cloned voice',
    whyItMatters: 'Personal touch reduces cancellations by 60%',
    icon: '📞',
    requirements: { minRevenue: 25000, minCustomers: 50, minTurnover: 30000 },
    monthlyCost: 200, costType: 'wallet',
    infrastructure: 'Railway (ovos-core + voicebox)',
    autoUnlockEligible: false,
    dependsOn: ['whatsapp_agent'], requiredServices: ['ovos_core', 'voicebox'],
  },

  // ─── TEAM 3 — OPERATIONS (Phase 3) ───────────────────────────────────────
  {
    featureName: 'outfit_suggestions',
    team: 'operations', phase: 3,
    displayName: 'AI Outfit Suggestions',
    description: 'Cross-sell matching blouse jewellery accessories',
    whyItMatters: 'Increases average order value by 30%',
    icon: '👗',
    requirements: { minRevenue: 10000, minCustomers: 25, minTurnover: 15000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (ollama + miniCPM)',
    autoUnlockEligible: true,
    dependsOn: [], requiredServices: ['ollama'],
  },
  {
    featureName: 'size_estimator',
    team: 'operations', phase: 3,
    displayName: 'AI Size Estimator',
    description: 'Customer takes photo, AI recommends correct size',
    whyItMatters: 'Reduces wrong-size returns by 70%',
    icon: '📏',
    requirements: { minRevenue: 10000, minCustomers: 25, minTurnover: 15000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (YOLO + miniCPM)',
    autoUnlockEligible: true,
    dependsOn: [], requiredServices: ['yolo', 'miniCPM'],
  },
  {
    featureName: 'competitor_intel',
    team: 'operations', phase: 3,
    displayName: 'Competitor Price Intelligence',
    description: 'Weekly automated competitor price monitoring',
    whyItMatters: 'Stay competitive, find underpriced opportunities',
    icon: '🔍',
    requirements: { minRevenue: 20000, minCustomers: 50, minTurnover: 25000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (browser-use + playwright)',
    autoUnlockEligible: true,
    dependsOn: [], requiredServices: ['browser_use'],
  },
  {
    featureName: 'fraud_detection',
    team: 'operations', phase: 3,
    displayName: 'Return Fraud Detection',
    description: 'AI analyses unboxing videos to detect fraud',
    whyItMatters: 'Reduces fraudulent return losses',
    icon: '🛡️',
    requirements: { minRevenue: 20000, minCustomers: 50, minTurnover: 25000 },
    monthlyCost: 0, costType: 'colab',
    infrastructure: 'Google Colab (MiniCPM-V + YOLO)',
    autoUnlockEligible: false,
    dependsOn: [], requiredServices: ['miniCPM', 'yolo', 'colab'],
  },
  {
    featureName: 'virtual_tryon',
    team: 'operations', phase: 3,
    displayName: 'Virtual Try-On',
    description: 'Customer sees saree draped on themselves',
    whyItMatters: 'Increases purchase confidence and conversion',
    icon: '🪞',
    requirements: { minRevenue: 50000, minCustomers: 100, minTurnover: 75000 },
    monthlyCost: 0, costType: 'colab',
    infrastructure: 'Google Colab (TRELLIS + SD-Forge)',
    autoUnlockEligible: false,
    dependsOn: ['virtual_ambassador'], requiredServices: ['trellis', 'sd_forge', 'colab'],
  },

  // ─── TEAM 4 — INTELLIGENCE (Phase 4) ─────────────────────────────────────
  {
    featureName: 'personalisation',
    team: 'intelligence', phase: 4,
    displayName: 'Personalised Recommendations',
    description: 'Show each customer products they will love',
    whyItMatters: 'Increases average order value and repeat purchases',
    icon: '🎯',
    requirements: { minRevenue: 50000, minCustomers: 100, minTurnover: 75000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (ollama + MongoDB)',
    autoUnlockEligible: true,
    dependsOn: ['customer_memory'], requiredServices: ['ollama'],
  },
  {
    featureName: 'churn_prediction',
    team: 'intelligence', phase: 4,
    displayName: 'Customer Churn Prediction',
    description: 'Predict which customers will stop buying and retain them',
    whyItMatters: 'Retaining customers costs 5x less than acquiring new ones',
    icon: '📊',
    requirements: { minRevenue: 50000, minCustomers: 100, minTurnover: 75000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (ruflo)',
    autoUnlockEligible: true,
    dependsOn: ['customer_memory'], requiredServices: ['ruflo'],
  },
  {
    featureName: 'agent_lightning',
    team: 'intelligence', phase: 4,
    displayName: 'Agent RL Improvement',
    description: 'Agents continuously improve from real interactions',
    whyItMatters: 'AI gets smarter every day automatically',
    icon: '⚡',
    requirements: { minRevenue: 100000, minCustomers: 300, minTurnover: 300000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'Oracle (agent-lightning)',
    autoUnlockEligible: true,
    dependsOn: ['whatsapp_agent', 'customer_memory'], requiredServices: ['agent_lightning'],
  },
  {
    featureName: 'nemo_finetuning',
    team: 'intelligence', phase: 4,
    displayName: 'Custom AI Model Training',
    description: 'Train AI specifically on AbhiSilks customer data',
    whyItMatters: 'AI becomes expert at your specific business',
    icon: '🤖',
    requirements: { minRevenue: 200000, minCustomers: 500, minTurnover: 500000 },
    monthlyCost: 0, costType: 'colab',
    infrastructure: 'Google Colab Pro (NeMo)',
    autoUnlockEligible: false,
    dependsOn: ['agent_lightning'], requiredServices: ['nemo', 'colab'],
  },

  // ─── TEAM 5 — SCALE (Phase 5) ────────────────────────────────────────────
  {
    featureName: 'cod_enabled',
    team: 'scale', phase: 5,
    displayName: 'Cash on Delivery',
    description: 'Enable COD payments for customers',
    whyItMatters: '60% of Indian customers prefer COD',
    icon: '💵',
    requirements: { minRevenue: 0, minCustomers: 0, minTurnover: 3000000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'No additional infrastructure',
    autoUnlockEligible: true,
    dependsOn: [], requiredServices: [],
  },
  {
    featureName: 'dedicated_gpu',
    team: 'scale', phase: 5,
    displayName: 'Dedicated GPU Server',
    description: 'Always-on GPU for instant content generation',
    whyItMatters: 'No wait time, generate reels in seconds not hours',
    icon: '🖥️',
    requirements: { minRevenue: 500000, minCustomers: 1000, minTurnover: 1000000 },
    monthlyCost: 8000, costType: 'wallet',
    infrastructure: 'RunPod dedicated GPU',
    autoUnlockEligible: false,
    dependsOn: ['content_pipeline', 'virtual_ambassador'], requiredServices: ['runpod'],
  },
  {
    featureName: 'vllm_server',
    team: 'scale', phase: 5,
    displayName: 'Production AI Server',
    description: 'Fast dedicated inference server for all AI tasks',
    whyItMatters: 'Handle 100x more AI requests simultaneously',
    icon: '🚀',
    requirements: { minRevenue: 500000, minCustomers: 1000, minTurnover: 1000000 },
    monthlyCost: 5000, costType: 'wallet',
    infrastructure: 'RunPod vLLM server',
    autoUnlockEligible: false,
    dependsOn: ['dedicated_gpu'], requiredServices: ['vllm', 'runpod'],
  },
  {
    featureName: 'full_automation',
    team: 'scale', phase: 5,
    displayName: 'Full Business Automation',
    description: 'All agents running simultaneously at full capacity',
    whyItMatters: 'Business runs itself while you focus on strategy',
    icon: '🏭',
    requirements: { minRevenue: 1000000, minCustomers: 2000, minTurnover: 3000000 },
    monthlyCost: 0, costType: 'free',
    infrastructure: 'All services combined',
    autoUnlockEligible: false,
    dependsOn: ['dedicated_gpu', 'vllm_server', 'nemo_finetuning'], requiredServices: [],
  },
];

async function seedFeatures() {
  const FeatureUnlock = require('../models/FeatureUnlock');

  for (const feature of features) {
    const existing = await FeatureUnlock.findOne({ featureName: feature.featureName });
    if (existing) {
      // Update fields but never overwrite isUnlocked if already true
      await FeatureUnlock.updateOne(
        { featureName: feature.featureName },
        { $set: { ...feature, ...(existing.isUnlocked ? { isUnlocked: true } : {}) } }
      );
    } else {
      await FeatureUnlock.create(feature);
    }
    console.log(`Seeded: ${feature.featureName}`);
  }

  const count = await FeatureUnlock.countDocuments();
  console.log(`\nTotal features in DB: ${count} (expected: 20)`);
}

// Allow running directly: node server/scripts/seed-features.js
if (require.main === module) {
  const mongoose = require('mongoose');
  require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
  mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/abhisilks')
    .then(() => seedFeatures())
    .then(() => process.exit(0))
    .catch(err => { console.error(err); process.exit(1); });
}

module.exports = seedFeatures;
