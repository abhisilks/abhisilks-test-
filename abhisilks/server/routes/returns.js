// server/routes/returns.js
const router = require('express').Router();
const ctrl   = require('../controllers/returnController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { returnVideoUpload } = require('../middleware/upload');
const { uploadLimiter }     = require('../middleware/rateLimiter');

// IMPORTANT: /my-returns MUST come before /:id
router.get( '/my-returns', authMiddleware, ctrl.getMyReturns);
router.get( '/',           authMiddleware, adminMiddleware, ctrl.getReturns);
router.post('/',
  authMiddleware,
  uploadLimiter,
  returnVideoUpload.fields([{ name: 'conditionVideo', maxCount: 1 }]),
  ctrl.createReturn
);
router.put('/:id', authMiddleware, adminMiddleware, ctrl.updateReturn);

module.exports = router;
