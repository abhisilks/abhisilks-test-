// server/services/translationService.js
// Section B — Translation using GLM-4 (best for HI/TE). Results cached in MongoDB.
'use strict';

const KnowledgeEntry = require('../models/KnowledgeEntry');
const inferenceService = require('./inferenceService');
const logger = require('../utils/logger');

// In-memory LRU-lite cache (500 entries max)
const _cache = new Map();
const MAX_CACHE = 500;

const LANG_NAMES = { en: 'English', hi: 'Hindi', te: 'Telugu' };

async function translate(text, targetLanguage) {
  if (!text || targetLanguage === 'en') return text;

  const cacheKey = `${targetLanguage}:${text.slice(0, 100)}`;
  if (_cache.has(cacheKey)) return _cache.get(cacheKey);

  try {
    const langName = LANG_NAMES[targetLanguage] || targetLanguage;
    const prompt   = `Translate this text to ${langName}. Output ONLY the translation, no explanation:\n\n${text}`;
    const result   = await inferenceService.generateSimple(prompt, {
      model: 'glm4', maxTokens: 512,
    });

    const translated = result.trim() || text;

    if (_cache.size >= MAX_CACHE) {
      const firstKey = _cache.keys().next().value;
      _cache.delete(firstKey);
    }
    _cache.set(cacheKey, translated);
    return translated;
  } catch (err) {
    logger.warn(`[Translation] Failed: ${err.message}`);
    return text; // return original on failure
  }
}

async function translateBatch(texts, targetLanguage) {
  return Promise.all(texts.map(t => translate(t, targetLanguage)));
}

module.exports = { translate, translateBatch };
