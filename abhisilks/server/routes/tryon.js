// server/routes/tryon.js
const router  = require('express').Router();
const ctrl    = require('../controllers/tryOnController');
const { authMiddleware } = require('../middleware/auth');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');

const tmpDir = path.join(__dirname, '../../tmp/tryon');
if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
const photoUpload = multer({ dest: tmpDir, limits: { fileSize: 20 * 1024 * 1024 } });

router.post('/analyze',       authMiddleware, photoUpload.single('photo'), ctrl.analyze);
router.post('/size-estimate', authMiddleware, photoUpload.single('photo'), ctrl.sizeEstimate);

module.exports = router;
