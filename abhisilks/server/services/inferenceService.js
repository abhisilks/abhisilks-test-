// server/services/inferenceService.js
// GROUP 5 — Production inference: vLLM in prod, ollama in dev.
// Provides a unified generate() interface used by agentService and others.
// Rules: S-4 (inference runs locally — no customer PII to external APIs)
'use strict';

const logger = require('../utils/logger');

const OLLAMA_URL  = process.env.OLLAMA_URL   || 'http://localhost:11434';
const VLLM_URL    = process.env.VLLM_API_URL || 'http://localhost:8000';
const BITNET_URL  = process.env.BITNET_URL   || 'http://localhost:8001';

const OLLAMA_MODEL   = process.env.AGENT_MODEL       || 'glm4';
const VLLM_MODEL     = process.env.VLLM_MODEL        || 'deepseek-r1';
const INFERENCE_MODEL= process.env.INFERENCE_MODEL   || 'deepseek-r1';

const IS_PROD = process.env.NODE_ENV === 'production';

// ── isAvailable() per provider ────────────────────────────────────────────────
async function isAvailable(provider = 'auto') {
  if (provider === 'vllm' || (provider === 'auto' && IS_PROD)) {
    try {
      const res = await fetch(`${VLLM_URL}/health`, { signal: AbortSignal.timeout(3000) });
      return res.ok;
    } catch { return false; }
  }
  if (provider === 'bitnet') {
    try {
      const res = await fetch(`${BITNET_URL}/health`, { signal: AbortSignal.timeout(3000) });
      return res.ok;
    } catch { return false; }
  }
  // ollama
  try {
    const res = await fetch(`${OLLAMA_URL}/api/version`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch { return false; }
}

// ── Core: OpenAI-compatible chat completions ──────────────────────────────────
async function _chatCompletions(baseUrl, model, messages, options = {}) {
  const res = await fetch(`${baseUrl}/v1/chat/completions`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({
      model,
      messages,
      temperature: options.temperature ?? 0.7,
      max_tokens:  options.maxTokens   ?? 1024,
      stream:      false,
    }),
    signal: AbortSignal.timeout(options.timeoutMs || 60_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

// ── Ollama native API ─────────────────────────────────────────────────────────
async function _ollamaGenerate(model, messages, options = {}) {
  const res = await fetch(`${OLLAMA_URL}/api/chat`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({
      model,
      messages,
      stream: false,
      options: {
        temperature: options.temperature ?? 0.7,
        num_predict: options.maxTokens   ?? 1024,
      },
    }),
    signal: AbortSignal.timeout(options.timeoutMs || 60_000),
  });
  if (!res.ok) throw new Error(`Ollama HTTP ${res.status}`);
  const data = await res.json();
  return data.message?.content || '';
}

// ── Primary: generate() — selects vLLM or ollama automatically ───────────────
async function generate(messages, options = {}) {
  // In production with vLLM available, use vLLM
  if (IS_PROD && process.env.VLLM_API_URL) {
    try {
      const text = await _chatCompletions(VLLM_URL, VLLM_MODEL, messages, options);
      logger.debug(`[Inference] vLLM (${VLLM_MODEL})`);
      return text;
    } catch (err) {
      logger.warn(`[Inference] vLLM failed (${err.message}), falling back to ollama`);
    }
  }

  // Default: ollama
  try {
    const model = options.model || OLLAMA_MODEL;
    const text  = await _ollamaGenerate(model, messages, options);
    logger.debug(`[Inference] ollama (${model})`);
    return text;
  } catch (err) {
    logger.error(`[Inference] ollama also failed: ${err.message}`);
    throw err;
  }
}

// ── Simple tasks: BitNet (CPU-only, fast) ─────────────────────────────────────
// Used for intent detection, language detection — saves GPU for complex tasks.
async function generateSimple(prompt, options = {}) {
  if (process.env.BITNET_URL) {
    try {
      const messages = [{ role: 'user', content: prompt }];
      const text = await _chatCompletions(BITNET_URL, 'bitnet', messages, {
        ...options, timeoutMs: 10_000,
      });
      logger.debug('[Inference] BitNet (CPU)');
      return text;
    } catch {
      // Fall through to ollama
    }
  }

  // Fallback: ollama with small model
  try {
    const messages = [{ role: 'user', content: prompt }];
    return await _ollamaGenerate('glm4', messages, { ...options, maxTokens: 128 });
  } catch (err) {
    logger.error(`[Inference] generateSimple failed: ${err.message}`);
    return '';
  }
}

module.exports = { isAvailable, generate, generateSimple };
