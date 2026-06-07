// server/routes/users.js
const router = require('express').Router();
const ctrl   = require('../controllers/userController');
const { authMiddleware } = require('../middleware/auth');

router.put('/profile',  authMiddleware, ctrl.updateProfile);
router.put('/password', authMiddleware, ctrl.updatePassword);

module.exports = router;
