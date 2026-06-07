const router = require('express').Router();
const ctrl   = require('../controllers/categoryController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { categoryUpload } = require('../middleware/upload');
const { cache } = require('../middleware/cache');

router.get(   '/',    cache(3600), ctrl.getCategories);
router.post(  '/',    authMiddleware, adminMiddleware, categoryUpload.single('image'), ctrl.createCategory);
router.put(   '/:id', authMiddleware, adminMiddleware, categoryUpload.single('image'), ctrl.updateCategory);
router.delete('/:id', authMiddleware, adminMiddleware, ctrl.deleteCategory);

module.exports = router;
