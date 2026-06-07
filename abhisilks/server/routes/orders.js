// server/routes/orders.js
const router = require('express').Router();
const ctrl   = require('../controllers/orderController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { unboxingUpload }  = require('../middleware/upload');
const { uploadLimiter }   = require('../middleware/rateLimiter');

// IMPORTANT: /my-orders MUST come before /:id to avoid route shadowing
router.get( '/my-orders', authMiddleware, ctrl.getMyOrders);
router.get( '/',          authMiddleware, adminMiddleware, ctrl.getOrders);
router.get( '/:id',       authMiddleware, ctrl.getOrderById);
router.post('/',          authMiddleware, ctrl.createOrder);
router.put( '/:id',       authMiddleware, adminMiddleware, ctrl.updateOrder);
router.delete('/:id',     authMiddleware, adminMiddleware, ctrl.deleteOrder);
router.post('/:id/unboxing-video',
  authMiddleware,
  uploadLimiter,
  unboxingUpload.single('unboxingVideo'),
  ctrl.uploadUnboxingVideo
);

module.exports = router;
