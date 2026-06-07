const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  title:         { type: String, required: true, trim: true },
  description:   { type: String, default: '' },
  price:         { type: Number, required: true, min: 0 },
  originalPrice: { type: Number, default: 0 },
  category:      { type: String, required: true },
  subCategory:   { type: String, default: '' },
  stock:         { type: Number, required: true, default: 0, min: 0 },
  imageUrl:      { type: String, required: true },
  images:        [{ type: String }],   // multiple images
  videoUrl:      { type: String, default: '' }, // product video
  fabric:        { type: String, default: '' },
  origin:        { type: String, default: '' },
  color:         { type: String, default: '' },
  isFeatured:    { type: Boolean, default: false },
  rating:        { type: Number, default: 4.5, min: 0, max: 5 },
  reviewCount:   { type: Number, default: 0 },
  createdAt:     { type: Date, default: Date.now },
  updatedAt:     { type: Date, default: Date.now },
});

productSchema.index({ category: 1 });
productSchema.index({ subCategory: 1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ price: 1 });
productSchema.index({ rating: -1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ title: 'text', description: 'text', category: 'text', color: 'text' });

module.exports = mongoose.model('Product', productSchema);
