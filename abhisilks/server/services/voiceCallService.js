// server/services/voiceCallService.js
// GROUP 4 — OVOS voice calls for delayed order notifications.
// Voice first, fallback to WhatsApp+SMS+email after 3 failed attempts.
// Rules: A-1 (delay notifications are pre-approved), C-5 (brand voice)
'use strict';

const Order        = require('../models/Order');
const Notification = require('../models/Notification');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');

const OVOS_API_URL     = process.env.OVOS_API_URL     || 'http://localhost:8181';
const OVOS_VOICE_PROFILE = process.env.OVOS_VOICE_PROFILE || 'mom_voice';
const TIMEOUT_MS       = 10_000;

// ── isAvailable() ─────────────────────────────────────────────────────────────
async function isAvailable() {
  try {
    const res = await fetch(`${OVOS_API_URL}/health`, { signal: AbortSignal.timeout(3000) });
    return res.ok;
  } catch { return false; }
}

// ── Build delay script ────────────────────────────────────────────────────────
function buildDelayScript(order, customer, delayDays, language = 'en') {
  const name        = customer.name || 'valued customer';
  const orderNum    = order.orderNumber || order._id;
  const productName = order.items?.[0]?.title || 'your order';
  const newDate     = new Date(Date.now() + delayDays * 24 * 60 * 60 * 1000)
    .toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
  const couponLine  = delayDays === 1
    ? 'We have added a ₹500 coupon to your account as our apology.'
    : 'We have added a special coupon to your account and will personally ensure your order arrives safely.';

  const scripts = {
    en: delayDays === 1
      ? `Hello ${name}, this is AbhiSilks. Your order ${orderNum} for ${productName} is running one day late. We sincerely apologise. ${couponLine} Your order will arrive by ${newDate}. Thank you for your patience.`
      : `Hello ${name}, this is AbhiSilks. We are very sorry to inform you that your order ${orderNum} for ${productName} is delayed by ${delayDays} days. We deeply apologise for this inconvenience. ${couponLine} Your revised delivery date is ${newDate}. Please call us if you need any assistance.`,

    hi: delayDays === 1
      ? `नमस्ते ${name}, यह AbhiSilks से है। आपका ऑर्डर ${orderNum} एक दिन की देरी से आएगा। हम बहुत माफी माँगते हैं। ${couponLine} आपका ऑर्डर ${newDate} तक पहुँच जाएगा। धन्यवाद।`
      : `नमस्ते ${name}, यह AbhiSilks से है। आपका ऑर्डर ${orderNum} ${delayDays} दिन की देरी से आएगा। हम बहुत खेद प्रकट करते हैं। ${couponLine} नई डिलीवरी तारीख ${newDate} है।`,

    te: delayDays === 1
      ? `నమస్కారం ${name}, ఇది AbhiSilks నుండి. మీ ఆర్డర్ ${orderNum} ఒక రోజు ఆలస్యంగా వస్తుంది. మేము చాలా క్షమాపణ కోరుతున్నాం. ${couponLine} మీ ఆర్డర్ ${newDate} నాటికి చేరుతుంది.`
      : `నమస్కారం ${name}, ఇది AbhiSilks నుండి. మీ ఆర్డర్ ${orderNum} ${delayDays} రోజులు ఆలస్యమవుతుంది. మేము చాలా క్షమాపణ కోరుతున్నాం. ${couponLine} కొత్త డెలివరీ తేది ${newDate}.`,
  };

  return scripts[language] || scripts.en;
}

// ── Initiate delay call via OVOS ──────────────────────────────────────────────
async function initiateDelayCall(order, customer, delayDays) {
  const phone    = customer.phone || order.customerInfo?.phone || '';
  const language = customer.language || 'en';

  if (!phone) {
    logger.warn(`[VoiceCall] No phone for order ${order.orderNumber}`);
    return { success: false, reason: 'no_phone' };
  }

  const script = buildDelayScript(order, customer, delayDays, language);

  try {
    const res = await fetch(`${OVOS_API_URL}/call`, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({
        phone,
        script,
        language,
        voice_profile: OVOS_VOICE_PROFILE,
        metadata: {
          orderId:   order._id.toString(),
          delayDays,
          source:    'abhisilks-delay-notification',
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!res.ok) {
      const body = await res.text().catch(() => '');
      logger.warn(`[VoiceCall] OVOS returned ${res.status}: ${body.slice(0, 100)}`);
      return { success: false, reason: `ovos_http_${res.status}` };
    }

    const data = await res.json().catch(() => ({}));
    logger.info(`[VoiceCall] Delay call initiated for order ${order.orderNumber}, callId: ${data.callId}`);

    // Log notification
    await Notification.create({
      type:    'voice',
      to:      phone,
      channel: 'delay_call',
      orderId: order._id,
      message: script.slice(0, 200),
      status:  'sent',
      sentAt:  new Date(),
    }).catch(() => {});

    return { success: true, callId: data.callId, status: data.status };

  } catch (err) {
    logger.warn(`[VoiceCall] OVOS unreachable: ${err.message}`);
    return { success: false, reason: 'ovos_offline' };
  }
}

// ── Handle call result webhook ────────────────────────────────────────────────
async function handleCallResult(callId, result, orderId) {
  try {
    const order = await Order.findById(orderId);
    if (!order) return;

    if (result.answered) {
      logger.info(`[VoiceCall] Call ${callId} answered — order ${order.orderNumber} customer notified`);
      order.notes = (order.notes || '') + `\n[Voice call answered ${new Date().toISOString()}]`;
      await order.save();
    } else {
      // Count previous call attempts from notifications
      const attempts = await Notification.countDocuments({
        orderId: order._id,
        type:    'voice',
        channel: 'delay_call',
        status:  'sent',
      });

      logger.info(`[VoiceCall] Call ${callId} not answered — attempt ${attempts} for order ${order.orderNumber}`);

      if (attempts < 3) {
        // Schedule retry in 2 hours (non-blocking)
        setTimeout(async () => {
          const { sendDelayNotification } = require('./callFallbackService');
          await sendDelayNotification(order, order.customerInfo || {}, 1).catch(() => {});
        }, 2 * 60 * 60 * 1000);
      } else {
        // 3 failed attempts — trigger WhatsApp+SMS+email fallback
        const { sendDelayNotification } = require('./callFallbackService');
        await sendDelayNotification(order, order.customerInfo || {}, 1, true);
      }
    }
  } catch (err) {
    logger.error(`[VoiceCall] handleCallResult error: ${err.message}`);
  }
}

module.exports = { isAvailable, initiateDelayCall, handleCallResult, buildDelayScript };
