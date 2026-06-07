// server/routes/approvals.js
// Owner HITL approval endpoints — admin only.
const router = require('express').Router();
const ctrl   = require('../controllers/approvalController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');

router.use(authMiddleware, adminMiddleware);

router.get( '/',           ctrl.getPendingApprovals);
router.get( '/history',    ctrl.getHistory);
router.post('/:id/approve',ctrl.approve);
router.post('/:id/reject', ctrl.reject);

// Called by cron/automaton to process re-alerts and cancellations
router.post('/process-timers', ctrl.processApprovalTimers);

module.exports = router;
