// server/services/onyxService.js
// GROUP 3 — Onyx knowledge base integration.
// Agents answer from verified knowledge only. Falls back to [] if onyx offline.
// Rules: S-4 (no customer PII to external), A-1 (search is pre-approved)
'use strict';

const logger = require('../utils/logger');

const ONYX_URL     = process.env.ONYX_URL     || 'http://localhost:8080';
const ONYX_API_KEY = process.env.ONYX_API_KEY || '';
const TIMEOUT_MS   = 5000;

function onyxHeaders() {
  const h = { 'Content-Type': 'application/json' };
  if (ONYX_API_KEY) h['Authorization'] = `Bearer ${ONYX_API_KEY}`;
  return h;
}

// ── isAvailable() ─────────────────────────────────────────────────────────────
async function isAvailable() {
  try {
    const res = await fetch(`${ONYX_URL}/api/health`, {
      headers: onyxHeaders(),
      signal:  AbortSignal.timeout(3000),
    });
    return res.ok;
  } catch { return false; }
}

// ── Search knowledge base ─────────────────────────────────────────────────────
// Called by agentService before every customer reply.
// Returns [] if onyx is offline — agent uses its own knowledge.
async function searchKnowledge(query, language = 'en') {
  if (!query) return [];
  try {
    const res = await fetch(`${ONYX_URL}/api/query`, {
      method:  'POST',
      headers: onyxHeaders(),
      body:    JSON.stringify({ query, language, top_k: 5 }),
      signal:  AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || data.documents || []).map(d => ({
      content:    d.content || d.text || d.answer || '',
      source:     d.source  || d.category || 'knowledge_base',
      confidence: d.score   || d.confidence || 0,
    }));
  } catch (err) {
    logger.debug(`[Onyx] searchKnowledge unavailable: ${err.message}`);
    return [];
  }
}

// ── Sync a product to onyx ────────────────────────────────────────────────────
async function syncProduct(product) {
  if (!(await isAvailable())) return false;
  try {
    const doc = {
      id:      `product_${product._id}`,
      source:  'product_catalog',
      content: [
        `Product: ${product.title}`,
        `Category: ${product.category}`,
        product.subCategory ? `Sub-category: ${product.subCategory}` : '',
        `Fabric: ${product.fabric || 'silk'}`,
        `Price: ₹${product.price}`,
        `Description: ${product.description}`,
        product.color ? `Colour: ${product.color}` : '',
        product.origin ? `Region: ${product.origin}` : '',
      ].filter(Boolean).join('\n'),
    };
    const res = await fetch(`${ONYX_URL}/api/documents`, {
      method:  'POST',
      headers: onyxHeaders(),
      body:    JSON.stringify(doc),
      signal:  AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok;
  } catch (err) {
    logger.warn(`[Onyx] syncProduct failed: ${err.message}`);
    return false;
  }
}

// ── Sync a weaver to onyx ─────────────────────────────────────────────────────
async function syncWeaver(weaver) {
  if (!(await isAvailable())) return false;
  try {
    const doc = {
      id:      `weaver_${weaver._id}`,
      source:  'weaver_stories',
      content: [
        `Weaver: ${weaver.name}`,
        weaver.village  ? `Village: ${weaver.village}`  : '',
        weaver.district ? `District: ${weaver.district}` : '',
        weaver.state    ? `State: ${weaver.state}`    : '',
        weaver.specialty?.length ? `Specialties: ${weaver.specialty.join(', ')}` : '',
        weaver.story    ? `Story: ${weaver.story}` : '',
      ].filter(Boolean).join('\n'),
    };
    const res = await fetch(`${ONYX_URL}/api/documents`, {
      method:  'POST',
      headers: onyxHeaders(),
      body:    JSON.stringify(doc),
      signal:  AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok;
  } catch (err) {
    logger.warn(`[Onyx] syncWeaver failed: ${err.message}`);
    return false;
  }
}

// ── Sync static policy documents ─────────────────────────────────────────────
async function syncPolicies() {
  if (!(await isAvailable())) return false;

  const policies = [
    {
      id:      'policy_returns',
      source:  'return_policy',
      content: `Return Policy: AbhiSilks accepts returns within 7 days of delivery. Customer must record an unboxing video at time of delivery. Return requests without unboxing video are not accepted. Refund processed within 5-7 business days after return pickup and inspection.`,
    },
    {
      id:      'policy_shipping',
      source:  'shipping_policy',
      content: `Shipping: AbhiSilks ships across India via India Post and courier partners. Delivery in 5-12 business days depending on location. Free shipping on all orders. We provide tracking number after dispatch. For remote areas (NE states, J&K) allow 12-15 days.`,
    },
    {
      id:      'policy_sizing',
      source:  'size_guide',
      content: `Size Guide: Standard saree length is 5.5 meters (suitable for most heights). Tall customers (5'6" and above) may prefer 6 meter sarees. Blouse piece included. Blouse sizes XS to XXXL available. Use our Try-On feature for personalised size recommendation.`,
    },
    {
      id:      'policy_care',
      source:  'care_instructions',
      content: `Care Instructions: Dry clean only for silk sarees. Store folded in cotton cloth. Keep away from direct sunlight. Do not wring or twist. For light stains, use mild detergent with cold water and gentle hand wash. Avoid machine wash.`,
    },
    {
      id:      'policy_payment',
      source:  'payment_info',
      content: `Payment: We accept UPI, credit/debit cards, net banking, and EMI via Razorpay. All payments are secure and encrypted. Cash on delivery available in select pincodes (based on turnover threshold). Prices are inclusive of all taxes.`,
    },
  ];

  let synced = 0;
  for (const policy of policies) {
    try {
      const res = await fetch(`${ONYX_URL}/api/documents`, {
        method:  'POST',
        headers: onyxHeaders(),
        body:    JSON.stringify(policy),
        signal:  AbortSignal.timeout(TIMEOUT_MS),
      });
      if (res.ok) synced++;
    } catch { /* non-blocking */ }
  }

  logger.info(`[Onyx] Synced ${synced}/${policies.length} policy documents`);
  return synced > 0;
}

module.exports = { isAvailable, searchKnowledge, syncProduct, syncWeaver, syncPolicies };
