// server/services/webhookService.js
// Section B — Outbound webhooks to registered endpoints. HMAC-signed, 3 retries.
// Events: order.created, order.delivered, payment.received, return.requested, product.low_stock
'use strict';

const crypto  = require('crypto');
const Webhook = require('../models/Webhook');
const logger  = require('../utils/logger');

const MAX_RETRIES = 3;
const RETRY_DELAYS = [5000, 30000, 120000]; // 5s, 30s, 2m

function _sign(payload, secret) {
  return crypto.createHmac('sha256', secret).update(JSON.stringify(payload)).digest('hex');
}

async function _deliver(webhook, event, data) {
  const payload   = { event, data, timestamp: new Date().toISOString() };
  const signature = _sign(payload, webhook.secret);

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(webhook.url, {
        method:  'POST',
        headers: {
          'Content-Type':       'application/json',
          'X-AbhiSilks-Event':  event,
          'X-AbhiSilks-Sig':    signature,
        },
        body:   JSON.stringify(payload),
        signal: AbortSignal.timeout(10_000),
      });

      if (res.ok) {
        logger.info(`[Webhook] Delivered ${event} to ${webhook.url}`);
        return;
      }
      logger.warn(`[Webhook] ${webhook.url} returned ${res.status} (attempt ${attempt + 1})`);
    } catch (err) {
      logger.warn(`[Webhook] ${webhook.url} unreachable: ${err.message} (attempt ${attempt + 1})`);
    }

    if (attempt < MAX_RETRIES - 1) {
      await new Promise(r => setTimeout(r, RETRY_DELAYS[attempt]));
    }
  }
  logger.error(`[Webhook] Giving up on ${webhook.url} for event ${event} after ${MAX_RETRIES} attempts`);
}

async function trigger(event, data) {
  try {
    const webhooks = await Webhook.find({ events: event, isActive: true }).lean();
    for (const webhook of webhooks) {
      // Non-blocking fire
      _deliver(webhook, event, data).catch(err =>
        logger.error(`[Webhook] _deliver error: ${err.message}`)
      );
    }
  } catch (err) {
    logger.error(`[Webhook] trigger error: ${err.message}`);
  }
}

module.exports = { trigger };
