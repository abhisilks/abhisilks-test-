// server/routes/wishlist.js — customer wishlist CRUD
'use strict';

const router  = require('express').Router();
const { authMiddleware } = require('../middleware/auth');
const Wishlist = require('../models/Wishlist');
const Product  = require('../models/Product');

// All routes require auth
router.use(authMiddleware);

// GET /api/v1/wishlist
router.get('/', async (req, res, next) => {
  try {
    const items = await Wishlist.find({ userId: req.user.id })
      .populate('productId', 'title price images stock category')
      .sort({ createdAt: -1 })
      .lean();
    res.json(items);
  } catch (err) { next(err); }
});

// POST /api/v1/wishlist
router.post('/', async (req, res, next) => {
  try {
    const { productId, notifyOnRestock = false, notifyOnSale = false } = req.body;
    if (!productId) return res.status(400).json({ message: 'productId required' });

    const existing = await Wishlist.findOne({ userId: req.user.id, productId });
    if (existing) return res.json(existing);

    const item = await Wishlist.create({ userId: req.user.id, productId, notifyOnRestock, notifyOnSale });
    res.status(201).json(item);
  } catch (err) { next(err); }
});

// DELETE /api/v1/wishlist/:productId
router.delete('/:productId', async (req, res, next) => {
  try {
    await Wishlist.deleteOne({ userId: req.user.id, productId: req.params.productId });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// PUT /api/v1/wishlist/:productId/notifications
router.put('/:productId/notifications', async (req, res, next) => {
  try {
    const { notifyOnRestock, notifyOnSale } = req.body;
    const update = {};
    if (notifyOnRestock !== undefined) update.notifyOnRestock = notifyOnRestock;
    if (notifyOnSale    !== undefined) update.notifyOnSale    = notifyOnSale;

    const item = await Wishlist.findOneAndUpdate(
      { userId: req.user.id, productId: req.params.productId },
      { $set: update },
      { new: true }
    );
    if (!item) return res.status(404).json({ message: 'Wishlist item not found' });
    res.json(item);
  } catch (err) { next(err); }
});

module.exports = router;
