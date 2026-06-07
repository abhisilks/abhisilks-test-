'use strict';
// server/services/smsService.js — MSG91 SMS fallback for critical notifications
const logger = require('../utils/logger');

function isAvailable() {
  return !!process.env.MSG91_AUTH_KEY;
}

async function sendSMS(phone, message) {
  if (!isAvailable()) {
    logger.warn('[SMS] MSG91_AUTH_KEY not configured — skipping SMS');
    return { success: false, reason: 'not_configured' };
  }
  try {
    const res = await fetch('https://api.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authkey: process.env.MSG91_AUTH_KEY,
      },
      body: JSON.stringify({
        template_id: process.env.MSG91_TEMPLATE_ID || '',
        sender:      process.env.MSG91_SENDER_ID || 'ABHSLK',
        mobiles:     phone.replace(/\D/g, '').replace(/^0/, '91'),
        VAR1:        message,
      }),
    });
    const data = await res.json();
    if (data.type === 'success') {
      logger.info(`[SMS] Sent to ${phone}`);
      return { success: true, messageId: data.request_id };
    }
    logger.warn(`[SMS] MSG91 error: ${JSON.stringify(data)}`);
    return { success: false, reason: data.message || 'api_error' };
  } catch (err) {
    logger.error(`[SMS] sendSMS error: ${err.message}`);
    return { success: false, reason: err.message };
  }
}

function sendOrderConfirmationSMS(phone, orderNumber, amount) {
  return sendSMS(phone,
    `AbhiSilks: Order #${orderNumber} confirmed. Amount: ₹${amount}. Track at abhisilks.com/orders`);
}

function sendDeliveryUpdateSMS(phone, orderNumber, status) {
  return sendSMS(phone, `AbhiSilks: Order #${orderNumber} is ${status}.`);
}

function sendDelayApologySMS(phone, orderNumber, newDate) {
  return sendSMS(phone,
    `AbhiSilks: Sorry for delay on order #${orderNumber}. New delivery: ${newDate}. ₹500 coupon added.`);
}

function sendOTPSMS(phone, otp) {
  return sendSMS(phone, `Your AbhiSilks OTP is: ${otp}. Valid 10 mins. Never share this.`);
}

module.exports = { isAvailable, sendSMS, sendOrderConfirmationSMS, sendDeliveryUpdateSMS, sendDelayApologySMS, sendOTPSMS };
