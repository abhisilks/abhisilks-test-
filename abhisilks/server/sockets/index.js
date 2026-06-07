// server/sockets/index.js
const logger        = require('../utils/logger');
const socketEmitter = require('../utils/socketEmitter');

let _io = null;

const initSocket = (io) => {
  _io = io;
  socketEmitter.init(io);

  io.on('connection', (socket) => {
    logger.debug(`Socket connected: ${socket.id}`);

    socket.on('join:admin', () => {
      socket.join('admins');
      socket.join('parent-room');
      logger.debug(`Socket ${socket.id} joined admins+parent-room`);
    });

    socket.on('join:owner', () => {
      socket.join('owner');
      socket.join('owner-room');
      socket.join('admins');
      logger.debug(`Socket ${socket.id} joined owner-room`);
    });

    socket.on('join:parent', () => {
      socket.join('parent-room');
      socket.join('admins');
      logger.debug(`Socket ${socket.id} joined parent-room`);
    });

    socket.on('join:user', (userId) => {
      socket.join(`user:${userId}`);
      socket.join(`user-${userId}`);
      logger.debug(`Socket ${socket.id} joined user:${userId}`);
    });

    socket.on('disconnect', () => {
      logger.debug(`Socket disconnected: ${socket.id}`);
    });
  });
};

const notifyAdmin = (event, data) => {
  if (!_io) return;
  _io.to('admins').emit(event, data);
};

const notifyUser = (userId, event, data) => {
  if (!_io) return;
  _io.to(`user:${userId}`).emit(event, data);
};

const getStatusMessage = (status) => {
  const msgs = {
    placed:     '🎉 Your order has been placed successfully!',
    confirmed:  '✅ Your order has been confirmed.',
    processing: '📦 Your order is being processed.',
    shipped:    '🚚 Your order has been shipped!',
    delivered:  '🎁 Your order is delivered! Please record your unboxing video now to enable returns.',
    cancelled:  'Your order has been cancelled.',
  };
  return msgs[status] || `Order status updated to ${status}`;
};

const broadcastOrderStatus = (order, status) => {
  if (order.user) {
    notifyUser(order.user.toString(), 'order:status', {
      orderId:     order._id,
      orderNumber: order.orderNumber,
      status,
      message:     getStatusMessage(status),
    });
  }
  notifyAdmin('order:status_changed', {
    orderId:     order._id,
    orderNumber: order.orderNumber,
    status,
  });
};

// ── Automaton events (Section 14) ────────────────────────────────────────────
const emitAutomatonAlert = (alert) => {
  if (!_io) return;
  _io.to('owner').emit('automaton:alert', { alert });
  _io.to('admins').emit('automaton:alert', { alert });
};

const emitAutomatonApproval = (approval) => {
  if (!_io) return;
  _io.to('owner').emit('automaton:approval', { approval });
};

const emitWalletLow = (balance, tier) => {
  if (!_io) return;
  _io.to('owner').emit('automaton:wallet-low', { balance, tier });
};

const emitReportReady = (reportId) => {
  if (!_io) return;
  _io.to('owner').emit('automaton:report-ready', { reportId });
};

// ── New order lifecycle events ────────────────────────────────────────────────
const emitOrderNew = (order) => {
  const data = { orderId: order._id, orderNumber: order.orderNumber, amount: order.totalAmount };
  if (_io) {
    _io.to('owner-room').emit('order:new', data);
    _io.to('parent-room').emit('order:new', data);
  }
};

const emitOrderPacked = (orderId, packedBy) => {
  if (_io) _io.to('owner-room').emit('order:packed', { orderId, packedBy });
};

const emitOrderDelivered = (order) => {
  if (_io) _io.to('owner-room').emit('order:delivered', { orderId: order._id, orderNumber: order.orderNumber });
};

const emitConversationEscalated = (data) => {
  if (_io) _io.to('owner-room').emit('conversation:escalated', data);
};

const emitStockLow = (product) => {
  if (_io) _io.to('owner-room').emit('stock:low', { productId: product._id, productName: product.title, stock: product.stock });
};

module.exports = {
  initSocket, notifyAdmin, notifyUser, broadcastOrderStatus, getStatusMessage,
  emitAutomatonAlert, emitAutomatonApproval, emitWalletLow, emitReportReady,
  emitOrderNew, emitOrderPacked, emitOrderDelivered, emitConversationEscalated, emitStockLow,
};
