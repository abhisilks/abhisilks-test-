// server/services/currencyService.js
// Section B — Display-only currency conversion. Always charge in INR.
'use strict';

const logger = require('../utils/logger');

// Rates cached in memory, refreshed daily
let _rates   = {};
let _lastFetched = 0;
const CACHE_MS = 24 * 60 * 60 * 1000;

const SUPPORTED = ['USD', 'EUR', 'GBP', 'AED', 'SGD', 'CAD', 'AUD'];

async function _refreshRates() {
  if (Date.now() - _lastFetched < CACHE_MS) return;
  try {
    // Free open exchange rates API (no key needed for limited use)
    const res = await fetch(
      'https://open.er-api.com/v6/latest/INR',
      { signal: AbortSignal.timeout(5000) }
    );
    if (res.ok) {
      const data = await res.json();
      _rates = data.rates || {};
      _lastFetched = Date.now();
      logger.info('[Currency] Rates refreshed');
    }
  } catch (err) {
    logger.warn(`[Currency] Rate refresh failed: ${err.message}`);
  }
}

async function convertDisplay(inrAmount, targetCurrency) {
  if (!targetCurrency || targetCurrency === 'INR') return { amount: inrAmount, currency: 'INR' };

  await _refreshRates();
  const rate = _rates[targetCurrency];
  if (!rate) return { amount: inrAmount, currency: 'INR', note: 'Display in INR — conversion unavailable' };

  const converted = Math.round(inrAmount * rate * 100) / 100;
  return {
    amount:   converted,
    currency: targetCurrency,
    inrAmount,
    note:     'Display only — payment processed in INR',
  };
}

module.exports = { convertDisplay, SUPPORTED };
