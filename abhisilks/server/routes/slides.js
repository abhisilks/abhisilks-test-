const router = require('express').Router();
const ctrl   = require('../controllers/slideController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { slideUpload } = require('../middleware/upload');

// Dedicated upload endpoint (fixes "Image upload failed" bug)
router.post('/upload',
  authMiddleware, adminMiddleware,
  slideUpload.single('image'),
  ctrl.uploadSlideImage
);

router.get(   '/all', authMiddleware, adminMiddleware, ctrl.getAllSlides);
router.get(   '/',    ctrl.getActiveSlides);
router.post(  '/',    authMiddleware, adminMiddleware, slideUpload.array('mediaFiles', 10), ctrl.createSlide);
router.put(   '/:id', authMiddleware, adminMiddleware, slideUpload.array('mediaFiles', 10), ctrl.updateSlide);
router.patch( '/:id/reorder', authMiddleware, adminMiddleware, ctrl.reorderSlide);
router.delete('/:id', authMiddleware, adminMiddleware, ctrl.deleteSlide);

module.exports = router;
