// server/routes/reviews.js
// Customer reviews — must have purchased the product.
// Low rating (<= 2) triggers specKit spec generation.
const router = require('express').Router();
const Review = require('../models/Review');
const Order  = require('../models/Order');
const { authMiddleware } = require('../middleware/auth');
const { validateReview, handleValidationErrors } = require('../middleware/validate');
const logger = require('../utils/logger');

// POST /api/v1/reviews
router.post('/', authMiddleware, validateReview, async (req, res, next) => {
  try {
    const { productId, orderId, rating, title, body, images } = req.body;

    if (!productId || !orderId || !rating)
      return res.status(400).json({ message: 'productId, orderId, and rating are required' });

    if (rating < 1 || rating > 5)
      return res.status(400).json({ message: 'Rating must be 1–5' });

    // Verify purchase
    const order = await Order.findOne({
      _id:  orderId,
      user: req.user._id,
      'items.product': productId,
    }).lean();
    if (!order)
      return res.status(403).json({ message: 'You can only review products you have purchased' });

    // One review per product per user
    const existing = await Review.findOne({ productId, userId: req.user._id });
    if (existing)
      return res.status(409).json({ message: 'You have already reviewed this product' });

    const review = await Review.create({
      productId,
      userId: req.user._id,
      orderId,
      rating,
      title:  title  || '',
      body:   body   || '',
      images: images || [],
    });

    // Low-rating spec generation (non-critical)
    if (rating <= 2) {
      try {
        const specKitService = require('../services/specKitService');
        await specKitService.generateSpec(body || title || '', 'review');
      } catch (err) {
        logger.warn('[Reviews] Spec generation failed:', err.message);
      }
    }

    return res.status(201).json({ success: true, review });
  } catch (err) { next(err); }
});

// GET /api/v1/products/:id/reviews
router.get('/products/:id/reviews', async (req, res, next) => {
  try {
    const reviews = await Review.find({
      productId:  req.params.id,
      isApproved: true,
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const total = reviews.length;
    const avgRating = total > 0
      ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / total) * 10) / 10
      : 0;

    const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach(r => { dist[r.rating] = (dist[r.rating] || 0) + 1; });

    return res.json({ reviews, total, avgRating, ratingDistribution: dist });
  } catch (err) { next(err); }
});

module.exports = router;
