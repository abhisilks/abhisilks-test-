const router = require('express').Router();
const ctrl   = require('../controllers/productController');
const { authMiddleware, adminMiddleware } = require('../middleware/auth');
const { productUpload } = require('../middleware/upload');
const { cache } = require('../middleware/cache');
const { validateProduct } = require('../middleware/validate');
const { validateObjectId } = require('../middleware/validateObjectId');

router.get( '/',    cache(300), ctrl.getProducts);
router.get( '/:id', validateObjectId, ctrl.getProductById);

// Admin: supports multi-file upload (images + video)
router.post('/',
  authMiddleware, adminMiddleware,
  productUpload.fields([
    { name: 'images', maxCount: 10 },
    { name: 'video',  maxCount: 1  },
  ]),
  validateProduct,
  ctrl.createProduct
);
router.put('/:id',
  authMiddleware, adminMiddleware,
  validateObjectId,
  productUpload.fields([
    { name: 'images', maxCount: 10 },
    { name: 'video',  maxCount: 1  },
  ]),
  validateProduct,
  ctrl.updateProduct
);

// Dedicated image upload endpoint for paste/drag-drop
router.post('/upload-image',
  authMiddleware, adminMiddleware,
  productUpload.single('image'),
  ctrl.uploadProductImage
);

router.delete('/:id', authMiddleware, adminMiddleware, validateObjectId, ctrl.deleteProduct);

module.exports = router;
