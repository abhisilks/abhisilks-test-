// server/routes/delivery.js
// Public endpoint for delivery estimation — used by product page and n8n.
const router = require('express').Router();
const { estimateDelivery } = require('../services/deliveryService');
const DeliveryPrediction   = require('../models/DeliveryPrediction');
const Order                = require('../models/Order');
const { authMiddleware }   = require('../middleware/auth');

// GET /api/delivery/estimate?pincode=500001&inStock=true&weaverDays=0
router.get('/estimate', async (req, res, next) => {
  try {
    const { pincode, inStock = 'true', weaverDays = '0', weaverPincode = '' } = req.query;
    if (!pincode || pincode.length !== 6 || isNaN(pincode)) {
      return res.status(400).json({ message: 'Valid 6-digit pincode required' });
    }
    const result = estimateDelivery({
      customerPincode:  pincode,
      inStock:          inStock === 'true',
      weaverDispatchDays: parseInt(weaverDays) || 0,
      ownerPincode:     process.env.OWNER_PINCODE || '500001',
      weaverPincode,
    });
    return res.json(result);
  } catch (err) { next(err); }
});

// POST /api/delivery/save — called by orderController after order created
// Saves prediction for analytics/AI learning
router.post('/save', authMiddleware, async (req, res, next) => {
  try {
    const { orderId, customerPincode, inStock, weaverDays, estimatedDays, estimatedDate } = req.body;
    const prediction = await DeliveryPrediction.create({
      orderId,
      customerPincode,
      inStock,
      weaverDays:     weaverDays || 0,
      estimatedDays,
      estimatedDate:  new Date(estimatedDate),
      ownerPincode:   process.env.OWNER_PINCODE || '500001',
    });
    return res.status(201).json(prediction);
  } catch (err) {
    // Non-critical — don't block order flow
    return res.status(200).json({ saved: false, reason: err.message });
  }
});

// GET /api/delivery/order/:orderId — tracking page
router.get('/order/:orderId', authMiddleware, async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.orderId).lean();
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // Access control
    if (req.user.role !== 'admin' && order.user?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const prediction = await DeliveryPrediction.findOne({ orderId: req.params.orderId }).lean();

    return res.json({ order, prediction });
  } catch (err) { next(err); }
});

module.exports = router;
