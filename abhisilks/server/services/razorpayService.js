// server/services/razorpayService.js
// Handles Razorpay order creation and payment verification.
// Add to .env: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET
const crypto = require('crypto');
const logger = require('../utils/logger');

// Lazy-load Razorpay so server starts even if package not installed yet
let Razorpay;
try {
  Razorpay = require('razorpay');
} catch {
  logger.warn('⚠️  razorpay package not installed. Run: npm install razorpay');
}

function getRazorpayInstance() {
  if (!Razorpay) throw new Error('Razorpay package not installed');
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET not set in .env');
  }
  return new Razorpay({
    key_id:     process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

/**
 * Create a Razorpay order.
 * @param {number} amountInRupees
 * @param {string} receiptId  - your internal order number
 */
async function createRazorpayOrder(amountInRupees, receiptId) {
  const instance = getRazorpayInstance();
  const order = await instance.orders.create({
    amount:   Math.round(amountInRupees * 100), // paise
    currency: 'INR',
    receipt:  receiptId,
    notes:    { source: 'AbhiSilks' },
  });
  return order;
}

/**
 * Verify Razorpay payment signature.
 * Call this after frontend receives razorpay_payment_id.
 */
function verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expectedSig = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return expectedSig === razorpay_signature;
}

module.exports = { createRazorpayOrder, verifyPaymentSignature };
