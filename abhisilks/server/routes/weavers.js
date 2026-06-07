// server/routes/weavers.js
const router           = require('express').Router();
const Weaver           = require('../models/Weaver');
const onyxService      = require('../services/onyxService');  // GROUP 3: sync on save
const knowledgeService = require('../services/knowledgeService');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const logger = require('../utils/logger');

// GET /api/weavers — admin only
router.get('/', authMiddleware, adminMiddleware, async (req, res, next) => {
  try {
    const weavers = await Weaver.find().sort({ createdAt: -1 }).lean();
    return res.json(weavers);
  } catch (err) { next(err); }
});

// GET /api/weavers/:id — admin only
router.get('/:id', authMiddleware, adminMiddleware, async (req, res, next) => {
  try {
    const weaver = await Weaver.findById(req.params.id).populate('products').lean();
    if (!weaver) return res.status(404).json({ message: 'Weaver not found' });
    return res.json(weaver);
  } catch (err) { next(err); }
});

// POST /api/weavers — admin only
router.post('/', authMiddleware, adminMiddleware, async (req, res, next) => {
  try {
    const weaver = new Weaver(req.body);
    await weaver.save();
    onyxService.syncWeaver(weaver).catch(() => {});  // GROUP 3: async, non-blocking
    knowledgeService.syncWeaver(weaver).catch(err => logger.warn('Knowledge syncWeaver failed:', err.message));
    logger.info(`[Weaver] Created: ${weaver.name}`);
    return res.status(201).json(weaver);
  } catch (err) { next(err); }
});

// PUT /api/weavers/:id — admin only
router.put('/:id', authMiddleware, adminMiddleware, async (req, res, next) => {
  try {
    const weaver = await Weaver.findByIdAndUpdate(
      req.params.id,
      { ...req.body, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!weaver) return res.status(404).json({ message: 'Weaver not found' });
    onyxService.syncWeaver(weaver).catch(() => {});  // GROUP 3: async, non-blocking
    knowledgeService.syncWeaver(weaver).catch(err => logger.warn('Knowledge syncWeaver failed:', err.message));
    return res.json(weaver);
  } catch (err) { next(err); }
});

// DELETE /api/weavers/:id — admin only
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res, next) => {
  try {
    await Weaver.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Weaver deleted' });
  } catch (err) { next(err); }
});

// GET /api/weavers/public/list — public, for media pipeline
// Returns minimal info for content generation (name, story, specialty)
router.get('/public/list', async (req, res, next) => {
  try {
    const weavers = await Weaver.find({ isActive: true })
      .select('name story specialty village state profileImage')
      .lean();
    return res.json(weavers);
  } catch (err) { next(err); }
});

module.exports = router;
