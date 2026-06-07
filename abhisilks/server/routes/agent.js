// server/routes/agent.js
const router  = require('express').Router();
const ctrl    = require('../controllers/agentController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');

const tmpDir = path.join(__dirname, '../../tmp/voice');
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
const voiceUpload = multer({ dest: tmpDir, limits: { fileSize: 50 * 1024 * 1024 } });

// Customer-facing (authenticated)
router.post('/chat',  authMiddleware, ctrl.chat);
router.post('/voice', authMiddleware, voiceUpload.single('audio'), ctrl.voice);

// Admin-only conversation views
router.get('/conversations/:customerId', authMiddleware, adminMiddleware, ctrl.getConversations);
router.get('/conversations',             authMiddleware, adminMiddleware, ctrl.getAllConversations);

module.exports = router;
