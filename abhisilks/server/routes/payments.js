// server/routes/payments.js
const router = require('express').Router();
const { authMiddleware, requireOwner } = require('../middleware/auth');
const { validatePayment, handleValidationErrors } = require('../middleware/validate');
const { createRazorpayOrder, verifyPaymentSignature } = require('../services/razorpayService');
const { createRefund } = require('../services/paymentService');
const Order = require('../models/Order');
const Notification = require('../models/Notification');
const { sendOrderConfirmation } = require('../services/whatsappService');
const auditService = require('../services/auditService');
const logger = require('../utils/logger');

// POST /api/payments/create-order
// Frontend calls this to get Razorpay order ID before showing payment modal
router.post('/create-order', authMiddleware, validatePayment, async (req, res, next) => {
  try {
    const { amount, orderId } = req.body;
    if (!amount) return res.status(400).json({ message: 'Amount required' });

    const receipt = orderId || `abhisilks_${Date.now()}`;
    const rzpOrder = await createRazorpayOrder(amount, receipt);

    return res.json({
      razorpayOrderId: rzpOrder.id,
      amount:          rzpOrder.amount,
      currency:        rzpOrder.currency,
      keyId:           process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    logger.error(`[Payment] create-order failed: ${err.message}`);
    // If Razorpay not configured, return graceful fallback
    if (err.message.includes('not set') || err.message.includes('not installed')) {
      return res.status(503).json({ message: 'Payment gateway not configured', code: 'PAYMENT_NOT_CONFIGURED' });
    }
    next(err);
  }
});

// POST /api/payments/verify
// Called after Razorpay payment success to verify signature and mark order paid
router.post('/verify', authMiddleware, async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

    const isValid = verifyPaymentSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature });
    if (!isValid) return res.status(400).json({ message: 'Invalid payment signature' });

    // Update order payment status
    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        paymentStatus: 'paid',
        paymentMethod: 'Razorpay',
        razorpayOrderId:   razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
        updatedAt:         new Date(),
      },
      { new: true }
    );

    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Send WhatsApp confirmation
    const lang = req.body.language || 'en';
    const waResult = await sendOrderConfirmation(order, lang);

    // Log notification
    if (order.customerInfo?.phone) {
      await Notification.create({
        type:    'whatsapp',
        to:      order.customerInfo.phone,
        channel: 'order_confirm',
        orderId: order._id,
        userId:  req.user._id,
        status:  waResult.sent ? 'sent' : 'failed',
        message: `Order confirmation for #${order.orderNumber}`,
        externalId: waResult.messageId || '',
        language: lang,
        sentAt:  waResult.sent ? new Date() : undefined,
      });
    }

    logger.info(`[Payment] Verified for order ${order.orderNumber}`);
    return res.json({ success: true, order });
  } catch (err) {
    logger.error(`[Payment] verify failed: ${err.message}`);
    next(err);
  }
});

// POST /api/payments/webhook
// Razorpay sends events here (configure in Razorpay dashboard)
// Note: this route receives raw body (set in server.js before express.json())
router.post('/webhook', async (req, res) => {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    // req.body is a Buffer (raw body middleware applied in server.js)
    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body);
    if (secret) {
      const crypto = require('crypto');
      const sig = req.headers['x-razorpay-signature'];
      const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
      if (sig !== expected) return res.status(400).json({ message: 'Invalid webhook signature' });
    }

    const parsed = JSON.parse(rawBody);
    const event   = parsed.event;
    const payload = parsed.payload;
    logger.info(`[Razorpay Webhook] ${event}`);

    if (event === 'payment.captured') {
      const paymentId = payload.payment.entity.id;
      logger.info(`[Razorpay] Payment captured: ${paymentId}`);
      // Order is already marked paid via /payments/verify — no extra action needed here
    }

    else if (event === 'payment.failed') {
      const paymentId = payload.payment.entity.id;
      const reason    = payload.payment.entity.error_description || 'Unknown';
      const rzpOrderId = payload.payment.entity.order_id;
      logger.warn(`[Razorpay] Payment failed: ${paymentId} — ${reason}`);
      if (rzpOrderId) {
        await Order.findOneAndUpdate(
          { razorpayOrderId: rzpOrderId },
          { paymentStatus: 'failed', updatedAt: new Date() }
        );
      }
    }

    else if (event === 'refund.created') {
      const refundId   = payload.refund.entity.id;
      const rzpOrderId = payload.refund.entity.notes?.razorpay_order_id
                      || payload.payment?.entity?.order_id;
      logger.info(`[Razorpay] Refund created: ${refundId}`);
      if (rzpOrderId) {
        await Order.findOneAndUpdate(
          { razorpayOrderId: rzpOrderId },
          { paymentStatus: 'refund_pending', updatedAt: new Date() }
        );
      }
    }

    else if (event === 'refund.processed') {
      const refundId   = payload.refund.entity.id;
      const rzpOrderId = payload.refund.entity.notes?.razorpay_order_id
                      || payload.payment?.entity?.order_id;
      logger.info(`[Razorpay] Refund processed: ${refundId}`);
      if (rzpOrderId) {
        await Order.findOneAndUpdate(
          { razorpayOrderId: rzpOrderId },
          { paymentStatus: 'refunded', status: 'cancelled', updatedAt: new Date() }
        );
      }
    }

    else if (event === 'payment.dispute.created') {
      const disputeId = payload.dispute?.entity?.id;
      const amount    = payload.dispute?.entity?.amount;
      logger.error(`[Razorpay] ⚠️  CHARGEBACK DISPUTE: ${disputeId}, amount: ${amount}`);
      // Log a notification so admin sees it in the dashboard
      await Notification.create({
        type:    'system',
        channel: 'dispute',
        message: `Razorpay chargeback dispute raised — ID: ${disputeId}, Amount: ₹${(amount / 100).toFixed(2)}`,
        status:  'pending',
      }).catch(() => {});
    }

    else {
      logger.info(`[Razorpay Webhook] Unhandled event (ignored): ${event}`);
    }

    return res.json({ status: 'ok' });
  } catch (err) {
    logger.error(`[Razorpay Webhook] Error: ${err.message}`);
    return res.status(500).json({ message: 'Webhook error' });
  }
});

// POST /api/payments/refund — owner initiates refund
router.post('/refund', authMiddleware, requireOwner, async (req, res, next) => {
  try {
    const { orderId, amount, reason } = req.body;
    if (!orderId || !amount) return res.status(400).json({ message: 'orderId and amount required' });

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (!order.razorpayPaymentId) return res.status(400).json({ message: 'No Razorpay payment ID on order' });

    const refund = await createRefund(order.razorpayPaymentId, amount, { orderId: String(orderId), reason: reason || '' });

    order.paymentStatus = 'refunded';
    order.status = 'cancelled';
    order.updatedAt = new Date();
    await order.save();

    await Notification.create({
      type: 'system', channel: 'refund',
      message: `Refund of ₹${amount} processed for order #${order.orderNumber}`,
      orderId: order._id, status: 'sent',
    }).catch(() => {});

    await auditService.logFinancialAction({
      userId: req.user._id, action: 'refund_issued',
      details: { orderId, amount, reason, refundId: refund.id },
    }).catch(() => {});

    logger.info(`[Payment] Refund ${refund.id} issued for order ${order.orderNumber}`);
    return res.json({ success: true, refundId: refund.id });
  } catch (err) {
    logger.error(`[Payment] refund failed: ${err.message}`);
    next(err);
  }
});

module.exports = router;
