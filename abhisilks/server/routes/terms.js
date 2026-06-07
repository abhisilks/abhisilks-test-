// server/routes/terms.js
const router = require('express').Router();
const ctrl   = require('../controllers/termsController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

router.get('/',  ctrl.getTerms);
router.put('/',  authMiddleware, adminMiddleware, ctrl.updateTerms);

module.exports = router;
