// server/services/whatsappService.js
// Sends WhatsApp messages via Meta Cloud API.
// Add to .env: WHATSAPP_API_TOKEN, WHATSAPP_PHONE_NUMBER_ID
// All messages are logged to the Notification collection.
const logger = require('../utils/logger');

const WA_URL = process.env.WHATSAPP_PHONE_NUMBER_ID
  ? `https://graph.facebook.com/v19.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
  : null;

const CONFIGURED = !!(process.env.WHATSAPP_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

// Normalise Indian phone number to E.164
function normalisePhone(phone) {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('91') && digits.length === 12) return digits;
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

// Core send function
async function sendTextMessage(phone, message) {
  if (!CONFIGURED) {
    logger.warn(`[WhatsApp] Not configured — skipping message to ${phone}`);
    return { sent: false, reason: 'NOT_CONFIGURED' };
  }
  const to = normalisePhone(phone);
  try {
    const res = await fetch(WA_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_API_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type:    'individual',
        to,
        type:    'text',
        text:    { body: message },
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      logger.error(`[WhatsApp] API error: ${JSON.stringify(data)}`);
      return { sent: false, reason: data?.error?.message || 'API_ERROR', raw: data };
    }
    logger.info(`[WhatsApp] Sent to ${to}: ${message.slice(0, 60)}…`);
    return { sent: true, messageId: data.messages?.[0]?.id };
  } catch (err) {
    logger.error(`[WhatsApp] Fetch error: ${err.message}`);
    return { sent: false, reason: err.message };
  }
}

// ─── Notification helpers used by orderController ────────────────────────────

async function sendOrderConfirmation(order, language = 'en') {
  const phone = order.customerInfo?.phone;
  if (!phone) return { sent: false, reason: 'NO_PHONE' };

  const msgs = {
    en: `✅ *Order Confirmed!*\n\nHi ${order.customerInfo.name},\nYour order *#${order.orderNumber}* has been placed successfully.\n\nTotal: ₹${order.totalAmount?.toLocaleString('en-IN')}\n\nWe'll notify you when it ships. Thank you for shopping with *AbhiSilks™* 🌸`,
    hi: `✅ *ऑर्डर कन्फर्म!*\n\nनमस्ते ${order.customerInfo.name},\nआपका ऑर्डर *#${order.orderNumber}* सफलतापूर्वक दर्ज हो गया है।\n\nकुल राशि: ₹${order.totalAmount?.toLocaleString('en-IN')}\n\n*AbhiSilks™* में खरीदारी के लिए धन्यवाद 🌸`,
    te: `✅ *ఆర్డర్ నిర్ధారించబడింది!*\n\nహలో ${order.customerInfo.name},\nమీ ఆర్డర్ *#${order.orderNumber}* విజయవంతంగా నమోదైంది.\n\nమొత్తం: ₹${order.totalAmount?.toLocaleString('en-IN')}\n\n*AbhiSilks™*లో షాపింగ్ చేసినందుకు ధన్యవాదాలు 🌸`,
  };
  return sendTextMessage(phone, msgs[language] || msgs.en);
}

async function sendShippingUpdate(order, trackingNumber, courierName, language = 'en') {
  const phone = order.customerInfo?.phone;
  if (!phone) return { sent: false, reason: 'NO_PHONE' };

  const msgs = {
    en: `🚚 *Your order is on its way!*\n\nOrder *#${order.orderNumber}*\nCourier: ${courierName}\nTracking: *${trackingNumber}*\n\nTrack at: abhisilks.com/tracking/${order._id}\n\nExpected delivery in 3–7 business days 🌸`,
    hi: `🚚 *आपका ऑर्डर रास्ते में है!*\n\nऑर्डर *#${order.orderNumber}*\nकूरियर: ${courierName}\nट्रैकिंग: *${trackingNumber}*\n\n3-7 कार्य दिवसों में डिलीवरी होगी 🌸`,
    te: `🚚 *మీ ఆర్డర్ దారిలో ఉంది!*\n\nఆర్డర్ *#${order.orderNumber}*\nకొరియర్: ${courierName}\nట్రాకింగ్: *${trackingNumber}*\n\n3-7 పని దినాలలో డెలివరీ అవుతుంది 🌸`,
  };
  return sendTextMessage(phone, msgs[language] || msgs.en);
}

async function sendDelayNotification(order, newEstimatedDate, reason, language = 'en') {
  const phone = order.customerInfo?.phone;
  if (!phone) return { sent: false, reason: 'NO_PHONE' };

  const dateStr = new Date(newEstimatedDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
  const msgs = {
    en: `⚠️ *Delivery Update*\n\nHi ${order.customerInfo.name},\nWe're sorry, your order *#${order.orderNumber}* is delayed.\n\nReason: ${reason}\nNew expected date: *${dateStr}*\n\nA discount coupon has been added to your account. We apologize for the inconvenience 🙏`,
    hi: `⚠️ *डिलीवरी अपडेट*\n\nनमस्ते ${order.customerInfo.name},\nखेद है, आपका ऑर्डर *#${order.orderNumber}* में देरी हो रही है।\n\nकारण: ${reason}\nनई अनुमानित तारीख: *${dateStr}*\n\nआपके खाते में डिस्काउंट कूपन जोड़ा गया है 🙏`,
    te: `⚠️ *డెలివరీ అప్‌డేట్*\n\nహలో ${order.customerInfo.name},\nమీ ఆర్డర్ *#${order.orderNumber}* ఆలస్యమవుతోంది.\n\nకారణం: ${reason}\nకొత్త తేదీ: *${dateStr}*\n\nమీ ఖాతాకు డిస్కౌంట్ కూపన్ జోడించబడింది 🙏`,
  };
  return sendTextMessage(phone, msgs[language] || msgs.en);
}

async function sendReturnUpdate(returnDoc, status, language = 'en') {
  const phone = returnDoc.customerInfo?.phone;
  if (!phone) return { sent: false, reason: 'NO_PHONE' };

  const statusMsgs = {
    approved: {
      en: `✅ *Return Approved!*\n\nYour return *#${returnDoc.returnId}* has been approved.\nRefund of ₹${returnDoc.refundAmount?.toLocaleString('en-IN')} will be processed in 5-7 business days.\n\n*AbhiSilks™* 🌸`,
      hi: `✅ *रिटर्न स्वीकृत!*\n\nआपका रिटर्न *#${returnDoc.returnId}* स्वीकृत हो गया है।\n₹${returnDoc.refundAmount?.toLocaleString('en-IN')} का रिफंड 5-7 दिनों में होगा। 🌸`,
      te: `✅ *రిటర్న్ ఆమోదించబడింది!*\n\nమీ రిటర్న్ *#${returnDoc.returnId}* ఆమోదించబడింది.\n₹${returnDoc.refundAmount?.toLocaleString('en-IN')} రీఫండ్ 5-7 రోజులలో అవుతుంది. 🌸`,
    },
    rejected: {
      en: `❌ *Return Update*\n\nYour return *#${returnDoc.returnId}* could not be approved.\nReason: ${returnDoc.adminNotes || 'Does not meet return criteria'}\n\nContact us on WhatsApp for support. *AbhiSilks™*`,
      hi: `❌ *रिटर्न अपडेट*\n\nआपका रिटर्न *#${returnDoc.returnId}* स्वीकृत नहीं हो सका।\nकारण: ${returnDoc.adminNotes || 'रिटर्न मानदंड पूरे नहीं हुए'}\n\nसहायता के लिए WhatsApp पर संपर्क करें।`,
      te: `❌ *రిటర్న్ అప్‌డేట్*\n\nమీ రిటర్న్ *#${returnDoc.returnId}* ఆమోదించబడలేదు.\nకారణం: ${returnDoc.adminNotes || 'రిటర్న్ నిబంధనలు నెరవేరలేదు'}\n\nసహాయానికి WhatsApp లో సంప్రదించండి.`,
    },
  };

  const msg = statusMsgs[status]?.[language] || statusMsgs[status]?.en;
  if (!msg) return { sent: false, reason: 'UNKNOWN_STATUS' };
  return sendTextMessage(phone, msg);
}

async function sendAdminAlert(message) {
  const adminPhone = process.env.ADMIN_WHATSAPP_PHONE;
  if (!adminPhone) return { sent: false, reason: 'NO_ADMIN_PHONE' };
  return sendTextMessage(adminPhone, `🔔 *AbhiSilks Admin Alert*\n\n${message}`);
}

module.exports = {
  sendTextMessage,
  sendOrderConfirmation,
  sendShippingUpdate,
  sendDelayNotification,
  sendReturnUpdate,
  sendAdminAlert,
  CONFIGURED,
};
