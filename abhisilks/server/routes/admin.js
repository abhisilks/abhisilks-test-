// server/routes/admin.js
const router = require('express').Router();
const ctrl   = require('../controllers/adminController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

router.get('/stats', authMiddleware, adminMiddleware, ctrl.getStats);

module.exports = router;
