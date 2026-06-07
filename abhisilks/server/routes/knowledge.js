// server/routes/knowledge.js
const router = require('express').Router();
const svc    = require('../services/knowledgeService');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

// Public search (used by agent internally — no auth required for GET)
router.get('/search', async (req, res, next) => {
  try {
    const { q, language, category, limit } = req.query;
    const entries = await svc.search({ query: q, language, category, limit: parseInt(limit) || 5 });
    return res.json(entries);
  } catch (err) { next(err); }
});

router.get('/category/:category', async (req, res, next) => {
  try {
    return res.json(await svc.getByCategory(req.params.category));
  } catch (err) { next(err); }
});

// Admin-only write operations
router.post('/',              authMiddleware, adminMiddleware, async (req, res, next) => {
  try { return res.status(201).json(await svc.create(req.body)); } catch (err) { next(err); }
});

router.put('/:id',            authMiddleware, adminMiddleware, async (req, res, next) => {
  try { return res.json(await svc.update(req.params.id, req.body)); } catch (err) { next(err); }
});

router.delete('/:id',         authMiddleware, adminMiddleware, async (req, res, next) => {
  try { return res.json(await svc.deactivate(req.params.id)); } catch (err) { next(err); }
});

router.post('/bulk-import',   authMiddleware, adminMiddleware, async (req, res, next) => {
  try {
    const { entries } = req.body;
    if (!Array.isArray(entries)) return res.status(400).json({ message: 'entries array required' });
    return res.json(await svc.bulkImportFromOnyx(entries));
  } catch (err) { next(err); }
});

module.exports = router;
