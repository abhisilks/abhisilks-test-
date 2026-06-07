// server/controllers/orderController.js
const Order   = require('../models/Order');
const Product = require('../models/Product');
const { notifyAdmin, notifyUser, broadcastOrderStatus, getStatusMessage } = require('../sockets');
const { uploadLimiter } = require('../middleware/rateLimiter');
const logger = require('../utils/logger');

// GET /api/orders  (admin only)
const getOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 100 } = req.query;
    const query = {};
    if (status && status !== 'all') query.status = status;

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    return res.json({ orders, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) { next(err); }
};

// GET /api/orders/my-orders
const getMyOrders = async (req, res, next) => {
  try {
    return res.json(await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean());
  } catch (err) { next(err); }
};

// GET /api/orders/:id
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).lean();
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (req.user.role !== 'admin' && order.user?.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Access denied' });
    return res.json(order);
  } catch (err) { next(err); }
};

// POST /api/orders
const createOrder = async (req, res, next) => {
  try {
    const { customerInfo, items, totalAmount, paymentMethod } = req.body;
    if (!customerInfo || !items || !totalAmount)
      return res.status(400).json({ message: 'Missing required fields' });

    const order = new Order({
      user: req.user._id,
      customerInfo,
      items,
      totalAmount,
      paymentMethod: paymentMethod || 'COD',
      status: 'placed',
    });
    await order.save();

    // Decrement stock
    for (const item of items) {
      if (item.product)
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    }

    notifyAdmin('order:new', {
      orderId:     order._id,
      orderNumber: order.orderNumber,
      amount:      totalAmount,
      customer:    customerInfo.name,
    });
    notifyUser(req.user._id.toString(), 'order:status', {
      orderId:     order._id,
      orderNumber: order.orderNumber,
      status:      'placed',
      message:     getStatusMessage('placed'),
    });

    return res.status(201).json(order);
  } catch (err) { next(err); }
};

// PUT /api/orders/:id  (admin only)
const updateOrder = async (req, res, next) => {
  try {
    const { status, paymentStatus, notes } = req.body;
    const update = { updatedAt: new Date() };
    if (status)                update.status        = status;
    if (paymentStatus)         update.paymentStatus = paymentStatus;
    if (notes !== undefined)   update.notes         = notes;

    const order = await Order.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (status) broadcastOrderStatus(order, status);

    // Post-payment hooks — all non-critical, never block order flow
    const isPaid = status === 'paid' || status === 'confirmed' || paymentStatus === 'paid';
    if (isPaid) {
      // Loyalty points
      try {
        const { featureFlagService } = require('../services/featureFlagService');
        if (await featureFlagService.isEnabled('LOYALTY')) {
          const loyaltyService = require('../services/loyaltyService');
          await loyaltyService.awardPoints(order.userId || order.user, order._id, order.totalAmount);
        }
      } catch (err) {
        logger.warn('[Order] Loyalty points failed, non-critical:', err.message);
      }

      // Parent WhatsApp notification
      try {
        const whatsappService = require('../services/whatsappService');
        const product = order.items && order.items[0];
        const lines = [
          `📦 New Order #${order.orderNumber}`,
          `Product: ${product?.name || product?.title || 'See admin panel'}`,
          order.items && order.items.length > 1
            ? `+ ${order.items.length - 1} more items`
            : '',
          'Pack and keep ready. Pickup soon.',
        ].filter(Boolean);
        await whatsappService.sendTextMessage(
          process.env.PARENTS_WHATSAPP_PHONE,
          lines.join('\n')
        );
      } catch (err) {
        logger.warn('[Order] Parent WhatsApp failed, non-critical:', err.message);
      }

      // Turnover tracking + milestone alerts
      try {
        const turnoverService = require('../services/turnoverService');
        await turnoverService.recordSale(order.totalAmount);
      } catch (err) {
        logger.warn('[Order] Turnover tracking failed, non-critical:', err.message);
      }

      // Business metrics + feature unlock triggers
      try {
        const metricsService = require('../services/metricsService');
        await metricsService.recordSale(order.totalAmount, order.userId || order.user);
      } catch (err) {
        logger.warn('[Order] Metrics recording failed, non-critical:', err.message);
      }
    }

    return res.json(order);
  } catch (err) { next(err); }
};

// DELETE /api/orders/:id  (admin only)
const deleteOrder = async (req, res, next) => {
  try {
    await Order.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Order deleted' });
  } catch (err) { next(err); }
};

// POST /api/orders/:id/unboxing-video
const uploadUnboxingVideo = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.user?.toString() !== req.user._id.toString())
      return res.status(403).json({ message: 'Access denied' });
    if (order.status !== 'delivered')
      return res.status(400).json({ message: 'Unboxing video only accepted for delivered orders' });
    if (order.isUnboxed)
      return res.status(400).json({ message: 'Unboxing video already submitted for this order' });
    if (!req.file)
      return res.status(400).json({ message: 'No video received. Please record your unboxing video in-app.' });

    const videoPath = `/uploads/videos/unboxing/${req.file.filename}`;
    await Order.findByIdAndUpdate(req.params.id, {
      isUnboxed:          true,
      unboxingVideo:      videoPath,
      unboxingRecordedAt: new Date(),
      updatedAt:          new Date(),
    });

    notifyUser(req.user._id.toString(), 'unboxing:complete', {
      orderId:     order._id,
      orderNumber: order.orderNumber,
      message:     '✅ Unboxing video saved! Return option is now available.',
    });

    return res.json({
      message:   'Unboxing video saved. Return option is now enabled.',
      isUnboxed: true,
      videoPath,
    });
  } catch (err) { next(err); }
};

module.exports = {
  getOrders, getMyOrders, getOrderById,
  createOrder, updateOrder, deleteOrder,
  uploadUnboxingVideo,
};
