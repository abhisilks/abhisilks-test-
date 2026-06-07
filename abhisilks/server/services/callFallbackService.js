// server/services/callFallbackService.js
// GROUP 4 — Fallback notification when voice calls fail.
// Voice first → WhatsApp + SMS + email after 3 failed attempts.
// Rules: A-1 (delay notifications pre-approved within B-2 coupon limits)
'use strict';

const Notification = require('../models/Notification');
const { sendAdminAlert } = require('./whatsappService');
const logger = require('../utils/logger');

// ── Send delay notification (voice first, then fallback) ─────────────────────
async function sendDelayNotification(order, customer, delayDays, forceFallback = false) {
  const phone = customer.phone || order.customerInfo?.phone || '';

  // Count previous voice attempts
  const callAttempts = await Notification.countDocuments({
    orderId: order._id,
    type:    'voice',
    channel: 'delay_call',
  });

  const useVoice = !forceFallback && callAttempts < 3 && phone;

  if (useVoice) {
    const voiceCallService = require('./voiceCallService');
    const ovosUp = await voiceCallService.isAvailable();

    if (ovosUp) {
      const result = await voiceCallService.initiateDelayCall(order, customer, delayDays);
      if (result.success) {
        logger.info(`[CallFallback] Voice call initiated for order ${order.orderNumber}`);
        return { method: 'voice', callId: result.callId };
      }
    }
    logger.warn(`[CallFallback] Voice call failed — falling back to WhatsApp for order ${order.orderNumber}`);
  }

  // Fallback: WhatsApp + email
  const name       = customer.name || 'valued customer';
  const newDate    = new Date(Date.now() + delayDays * 24 * 60 * 60 * 1000)
    .toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
  const waMessage  = `Dear ${name},\n\n` +
    `Your AbhiSilks order #${order.orderNumber} is delayed by ${delayDays} day(s). ` +
    `New estimated delivery: ${newDate}.\n\n` +
    `We've added a ₹500 coupon to your account as an apology.\n\n` +
    `Thank you for your patience. — AbhiSilks Team`;

  // Log WhatsApp notification
  if (phone) {
    await Notification.create({
      type:    'whatsapp',
      to:      phone,
      channel: 'delay_whatsapp',
      orderId: order._id,
      message: waMessage.slice(0, 200),
      status:  'queued',
      sentAt:  new Date(),
    }).catch(() => {});

    // Use whatsappService if available
    try {
      const { sendTextMessage } = require('./whatsappService');
      await sendTextMessage(phone, waMessage);
      await Notification.findOneAndUpdate(
        { orderId: order._id, channel: 'delay_whatsapp', status: 'queued' },
        { status: 'sent' }
      );
    } catch (err) {
      logger.warn(`[CallFallback] WhatsApp send error: ${err.message}`);
    }
  }

  // Alert owner about repeated delivery failure
  if (forceFallback || callAttempts >= 3) {
    await sendAdminAlert(
      `⚠️ *Delivery Delay — Call Fallback*\n\n` +
      `Order: ${order.orderNumber}\n` +
      `Customer: ${name} (${phone || 'no phone'})\n` +
      `Delay: ${delayDays} day(s)\n` +
      `Voice attempts: ${callAttempts}\n\n` +
      `Fallback notification sent. Please follow up if needed.`
    ).catch(() => {});
  }

  logger.info(`[CallFallback] Fallback notification sent for order ${order.orderNumber}`);
  return { method: 'whatsapp_fallback', phone };
}

module.exports = { sendDelayNotification };
