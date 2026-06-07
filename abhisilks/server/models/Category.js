const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name:        { type: String, required: true, unique: true, trim: true },
  slug:        { type: String, required: true, unique: true },
  description: { type: String, default: '' },
  emoji:       { type: String, default: '' },
  color:       { type: String, default: '' },
  imageUrl:    { type: String, default: '' }, // uploaded category photo
  autoImageUrl:{ type: String, default: '' }, // auto-fetched internet image
  parentId:    { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  order:       { type: Number, default: 0 },
  createdAt:   { type: Date, default: Date.now },
});

categorySchema.index({ name: 1 });
categorySchema.index({ slug: 1 });
categorySchema.index({ parentId: 1 });

module.exports = mongoose.model('Category', categorySchema);
