const Product          = require('../models/Product');
const onyxService      = require('../services/onyxService');
const knowledgeService = require('../services/knowledgeService');
const { invalidate }   = require('../middleware/cache');

// Cloudinary gives full https:// URL in req.file.path — no manual path building needed

// POST /api/products/upload-image
const uploadProductImage = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file received' });
    const imageUrl = req.file.path;   // ← full Cloudinary https:// URL
    return res.json({ imageUrl, url: imageUrl });
  } catch (err) { next(err); }
};

// GET /api/products
const getProducts = async (req, res, next) => {
  try {
    const { category, subCategory, search, featured, sort, limit = 50, page = 1 } = req.query;
    const query = {};

    if (category && category !== 'all') query.category = category;
    if (subCategory && subCategory !== 'all') query.subCategory = subCategory;
    if (featured === 'true') query.isFeatured = true;
    if (search) {
      query.$or = [
        { title:       { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { category:    { $regex: search, $options: 'i' } },
        { subCategory: { $regex: search, $options: 'i' } },
        { color:       { $regex: search, $options: 'i' } },
      ];
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc')  sortObj = { price: 1 };
    if (sort === 'price_desc') sortObj = { price: -1 };
    if (sort === 'rating')     sortObj = { rating: -1 };

    const skip  = (parseInt(page) - 1) * parseInt(limit);
    const total = await Product.countDocuments(query);
    const products = await Product.find(query).sort(sortObj).skip(skip).limit(parseInt(limit)).lean();

    return res.json({ products, total, page: parseInt(page), pages: Math.ceil(total / parseInt(limit)) });
  } catch (err) { next(err); }
};

// GET /api/products/:id
const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id).lean();
    if (!product) return res.status(404).json({ message: 'Product not found' });
    return res.json(product);
  } catch (err) { next(err); }
};

const handleFileFields = (req, body) => {
  const update = { ...body };

  if (req.files) {
    if (req.files.images && req.files.images.length > 0) {
      const urls = req.files.images.map(f => f.path);   // ← f.path not f.filename
      if (!update.imageUrl) update.imageUrl = urls[0];
      update.images = [...(update.images || []), ...urls];
    }
    if (req.files.video && req.files.video.length > 0) {
      update.videoUrl = req.files.video[0].path;         // ← f.path not f.filename
    }
  }

  // Parse images if sent as JSON string
  if (typeof update.images === 'string') {
    try { update.images = JSON.parse(update.images); } catch { update.images = []; }
  }

  return update;
};

// POST /api/products
const createProduct = async (req, res, next) => {
  try {
    const data    = handleFileFields(req, req.body);
    const product = new Product({ ...data, updatedAt: new Date() });
    await product.save();
    onyxService.syncProduct(product).catch(() => {});  // GROUP 3: async, non-blocking
    knowledgeService.syncProduct(product).catch(err => require('../utils/logger').warn('Knowledge sync failed:', err.message));
    invalidate('/api/v1/products').catch(() => {});
    return res.status(201).json(product);
  } catch (err) { next(err); }
};

// PUT /api/products/:id
const updateProduct = async (req, res, next) => {
  try {
    const data    = handleFileFields(req, req.body);
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { ...data, updatedAt: new Date() },
      { new: true, runValidators: true }
    );
    if (!product) return res.status(404).json({ message: 'Product not found' });
    onyxService.syncProduct(product).catch(() => {});  // GROUP 3: async, non-blocking
    knowledgeService.syncProduct(product).catch(err => require('../utils/logger').warn('Knowledge sync failed:', err.message));
    invalidate('/api/v1/products').catch(() => {});
    return res.json(product);
  } catch (err) { next(err); }
};

// DELETE /api/products/:id
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    return res.json({ message: 'Product deleted' });
  } catch (err) { next(err); }
};

module.exports = { uploadProductImage, getProducts, getProductById, createProduct, updateProduct, deleteProduct };
