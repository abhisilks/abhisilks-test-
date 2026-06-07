// server/services/unityCatalogService.js
'use strict';
const logger = require('../utils/logger');

const BASE_URL = () => process.env.UNITY_CATALOG_URL || 'http://localhost:8080';

function isAvailable() {
  return !!process.env.UNITY_CATALOG_URL;
}

async function registerModel(modelName, version, metrics = {}, filePath = '') {
  if (!isAvailable()) return { available: false };
  try {
    const res = await fetch(`${BASE_URL()}/api/2.0/mlflow/registered-models/create`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name: modelName }),
      signal:  AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    logger.info(`[UnityCatalog] Registered model: ${modelName} v${version}`);
    return { registered: true, modelName, version };
  } catch (err) {
    logger.warn(`[UnityCatalog] registerModel error: ${err.message}`);
    return { registered: false, error: err.message };
  }
}

async function registerDataset(name, description, mongoCollection) {
  if (!isAvailable()) return { available: false };
  try {
    const res = await fetch(`${BASE_URL()}/api/2.0/unity-catalog/schemas`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name, comment: description, source: `mongodb:${mongoCollection}` }),
      signal:  AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { registered: true, name };
  } catch (err) {
    logger.warn(`[UnityCatalog] registerDataset error: ${err.message}`);
    return { registered: false, error: err.message };
  }
}

async function listModels() {
  if (!isAvailable()) return [];
  try {
    const res = await fetch(`${BASE_URL()}/api/2.0/mlflow/registered-models/list`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.registered_models || [];
  } catch { return []; }
}

module.exports = { isAvailable, registerModel, registerDataset, listModels };
