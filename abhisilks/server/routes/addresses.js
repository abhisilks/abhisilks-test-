// server/routes/addresses.js — customer address book
'use strict';

const router  = require('express').Router();
const { authMiddleware } = require('../middleware/auth');
const { validateAddress } = require('../middleware/validate');
const Address = require('../models/Address');

router.use(authMiddleware);

// GET /api/v1/addresses
router.get('/', async (req, res, next) => {
  try {
    const addresses = await Address.find({ userId: req.user.id }).sort({ isDefault: -1, createdAt: -1 }).lean();
    res.json(addresses);
  } catch (err) { next(err); }
});

// POST /api/v1/addresses
router.post('/', validateAddress, async (req, res, next) => {
  try {
    const { label, name, phone, line1, line2, city, state, pincode, country = 'India' } = req.body;
    if (!name || !line1 || !city) return res.status(400).json({ message: 'name, line1, city required' });

    const count = await Address.countDocuments({ userId: req.user.id });
    const address = await Address.create({
      userId: req.user.id,
      label:  label || 'Home',
      name, phone, line1, line2, city, state, pincode, country,
      isDefault: count === 0,
    });
    res.status(201).json(address);
  } catch (err) { next(err); }
});

// PUT /api/v1/addresses/:id
router.put('/:id', validateAddress, async (req, res, next) => {
  try {
    const address = await Address.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: req.body },
      { new: true, runValidators: true }
    );
    if (!address) return res.status(404).json({ message: 'Address not found' });
    res.json(address);
  } catch (err) { next(err); }
});

// DELETE /api/v1/addresses/:id
router.delete('/:id', async (req, res, next) => {
  try {
    await Address.deleteOne({ _id: req.params.id, userId: req.user.id });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// PUT /api/v1/addresses/:id/default
router.put('/:id/default', async (req, res, next) => {
  try {
    await Address.updateMany({ userId: req.user.id }, { $set: { isDefault: false } });
    const address = await Address.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: { isDefault: true } },
      { new: true }
    );
    if (!address) return res.status(404).json({ message: 'Address not found' });
    res.json(address);
  } catch (err) { next(err); }
});

module.exports = router;
