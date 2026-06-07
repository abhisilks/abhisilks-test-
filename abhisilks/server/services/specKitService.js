// server/services/specKitService.js
// GROUP 7 — spec-kit: customer feedback → structured feature spec.
// Owner approves specs before openHandsService implements them.
// Rules: A-2 (new features need owner approval), S-4 (anonymise before spec generation)
'use strict';

const FeatureSpec = require('../models/FeatureSpec');
const { sendAdminAlert } = require('./whatsappService');
const inferenceService = require('./inferenceService');
const logger = require('../utils/logger');

// ── Generate spec from feedback ───────────────────────────────────────────────
async function generateSpec(feedback, source = 'review', customerId = null) {
  // Anonymise — never include customer PII in spec (S-4)
  const anonymised = feedback.replace(/\b[\w.+-]+@[\w-]+\.[a-z]{2,}\b/gi, '[email]')
    .replace(/\b\d{10}\b/g, '[phone]')
    .replace(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g, '[name]');

  let specText = '';

  // Try spec-kit API first (if running), then fall back to inferenceService
  const SPEC_KIT_URL = process.env.SPEC_KIT_URL || '';
  if (SPEC_KIT_URL) {
    try {
      const res = await fetch(`${SPEC_KIT_URL}/api/spec`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ feedback: anonymised, source }),
        signal:  AbortSignal.timeout(30_000),
      });
      if (res.ok) {
        const data = await res.json();
        specText = data.spec || data.output || '';
      }
    } catch { /* fall through */ }
  }

  // Fallback: use local LLM to structure the feedback
  if (!specText) {
    try {
      specText = await inferenceService.generate([
        {
          role: 'system',
          content: `You are a product requirements analyst for an e-commerce silk saree business.
Convert customer feedback into a structured feature specification.
Format: Title, Problem Statement, Proposed Solution, Acceptance Criteria (3-5 points), Priority (low/medium/high).
Be specific and actionable. Keep it under 300 words.`,
        },
        { role: 'user', content: `Customer feedback (${source}):\n"${anonymised}"` },
      ], { maxTokens: 400, temperature: 0.3 });
    } catch (err) {
      logger.warn(`[SpecKit] LLM spec generation failed: ${err.message}`);
      specText = `Feature request from ${source}:\n\n${anonymised}`;
    }
  }

  const spec = await FeatureSpec.create({
    feedback:  anonymised,
    source,
    spec:      specText,
    status:    'pending',
    createdAt: new Date(),
  });

  await sendAdminAlert(
    `💡 *New Feature Spec*\n\nSource: ${source}\n\n${specText.slice(0, 300)}…\n\n` +
    `Review and approve in /owner/system.`
  ).catch(() => {});

  logger.info(`[SpecKit] Spec generated: ${spec._id}`);
  return spec;
}

module.exports = { generateSpec };
