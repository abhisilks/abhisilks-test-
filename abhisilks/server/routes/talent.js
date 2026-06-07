// server/routes/talent.js
// Virtual ambassador management — admin only.
const router = require('express').Router();
const ctrl   = require('../controllers/talentController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

router.use(authMiddleware, adminMiddleware);

router.get( '/',                     ctrl.getTalent);
router.post('/',                     ctrl.upsertTalent);
router.post('/request-mom-consent',  ctrl.requestMomConsent);
router.post('/request-owner-approval', ctrl.requestOwnerApproval);
router.post('/set-active',           ctrl.setActive);

module.exports = router;
