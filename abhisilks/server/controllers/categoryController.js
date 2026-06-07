const Category = require('../models/Category');

const toSlug = (name) => name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');

// GET /api/categories
const getCategories = async (req, res, next) => {
  try {
    const cats = await Category.find().sort({ order: 1, name: 1 }).lean();
    return res.json(cats);
  } catch (err) { next(err); }
};

// POST /api/categories
const createCategory = async (req, res, next) => {
  try {
    const { name, description, emoji, color, parentId, order } = req.body;
    if (!name) return res.status(400).json({ message: 'Category name required' });

    const count    = await Category.countDocuments();
    const slug     = toSlug(name);
    const catData  = {
      name, slug,
      description: description || '',
      emoji:       emoji || '',
      color:       color || '',
      parentId:    parentId || null,
      order:       order ?? count,
    };

    // Handle uploaded category image
    if (req.file) {
      catData.imageUrl = `/uploads/categories/${req.file.filename}`;
    } else if (req.body.imageUrl) {
      catData.imageUrl = req.body.imageUrl;
    }

    const category = new Category(catData);
    await category.save();
    return res.status(201).json(category);
  } catch (err) {
    if (err.code === 11000)
      return res.status(400).json({ message: 'Category already exists' });
    next(err);
  }
};

// PUT /api/categories/:id
const updateCategory = async (req, res, next) => {
  try {
    const { name, description, emoji, color, parentId, order, imageUrl, autoImageUrl } = req.body;
    const update = {
      description: description || '',
      emoji:       emoji || '',
      color:       color || '',
    };
    if (name)                    { update.name = name; update.slug = toSlug(name); }
    if (parentId !== undefined)    update.parentId     = parentId || null;
    if (order !== undefined)       update.order        = order;
    if (imageUrl !== undefined)    update.imageUrl     = imageUrl;
    if (autoImageUrl !== undefined) update.autoImageUrl = autoImageUrl;

    // Handle uploaded category image
    if (req.file) update.imageUrl = `/uploads/categories/${req.file.filename}`;

    const category = await Category.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!category) return res.status(404).json({ message: 'Category not found' });
    return res.json(category);
  } catch (err) { next(err); }
};

// DELETE /api/categories/:id
const deleteCategory = async (req, res, next) => {
  try {
    await Category.deleteMany({ parentId: req.params.id });
    await Category.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Deleted' });
  } catch (err) { next(err); }
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
