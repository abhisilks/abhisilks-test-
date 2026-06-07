'use strict';
// server/services/paymentService.js
// Thin wrapper over razorpayService with isAvailable() guard.
const crypto = require('crypto');
const logger = require('../utils/logger');

let Razorpay;
try { Razorpay = require('razorpay'); } catch { /* not installed */ }

function isAvailable() {
  return !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

function getInstance() {
  if (!Razorpay) throw new Error('razorpay package not installed — run: npm install razorpay');
  if (!isAvailable()) throw new Error('RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET not configured');
  return new Razorpay({
    key_id:     process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

async function createRazorpayOrder(amountInRupees, orderId) {
  const rzp = getInstance();
  return rzp.orders.create({
    amount:   Math.round(amountInRupees * 100),
    currency: 'INR',
    receipt:  String(orderId).slice(0, 40),
    notes:    { source: 'AbhiSilks', orderId: String(orderId) },
  });
}

function verifyPayment(razorpayOrderId, paymentId, signature) {
  const body = `${razorpayOrderId}|${paymentId}`;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return expected === signature;
}

async function createRefund(paymentId, amountInRupees, notes = {}) {
  const rzp = getInstance();
  return rzp.payments.refund(paymentId, {
    amount: Math.round(amountInRupees * 100),
    notes,
  });
}

module.exports = { isAvailable, createRazorpayOrder, verifyPayment, createRefund };
