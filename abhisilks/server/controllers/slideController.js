const Slide = require('../models/Slide');

// Cloudinary gives full https:// URL in req.file.path — no manual path building needed

// POST /api/slides/upload  — dedicated upload endpoint
const uploadSlideImage = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file received' });
    const imageUrl = req.file.path;   // ← full Cloudinary https:// URL
    return res.json({ imageUrl, url: imageUrl, path: imageUrl });
  } catch (err) { next(err); }
};

// GET /api/slides  (public — active only)
const getActiveSlides = async (req, res, next) => {
  try {
    return res.json(await Slide.find({ active: true }).sort({ order: 1 }).lean());
  } catch (err) { next(err); }
};

// GET /api/slides/all  (admin)
const getAllSlides = async (req, res, next) => {
  try {
    return res.json(await Slide.find().sort({ order: 1 }).lean());
  } catch (err) { next(err); }
};

// POST /api/slides  (admin)
const createSlide = async (req, res, next) => {
  try {
    const count     = await Slide.countDocuments();
    const slideData = { ...req.body, order: count };

    // Handle multiple uploaded files — use Cloudinary path (full URL)
    if (req.files && req.files.length > 0) {
      const urls = req.files.map(f => f.path);   // ← f.path not f.filename
      slideData.mediaUrl  = urls[0];
      slideData.imageUrl  = urls[0];
      slideData.mediaUrls = urls;
      slideData.mediaType = req.files[0].mimetype.startsWith('video/') ? 'video' : 'image';
    }

    // Parse mediaUrls if sent as JSON string
    if (typeof slideData.mediaUrls === 'string') {
      try { slideData.mediaUrls = JSON.parse(slideData.mediaUrls); } catch {}
    }

    const slide = new Slide(slideData);
    await slide.save();
    return res.status(201).json(slide);
  } catch (err) { next(err); }
};

// PUT /api/slides/:id  (admin)
const updateSlide = async (req, res, next) => {
  try {
    const update = { ...req.body };

    if (req.files && req.files.length > 0) {
      const urls = req.files.map(f => f.path);   // ← f.path not f.filename
      update.mediaUrl  = urls[0];
      update.imageUrl  = urls[0];
      update.mediaUrls = urls;
      update.mediaType = req.files[0].mimetype.startsWith('video/') ? 'video' : 'image';
    }

    if (typeof update.mediaUrls === 'string') {
      try { update.mediaUrls = JSON.parse(update.mediaUrls); } catch {}
    }

    const slide = await Slide.findByIdAndUpdate(req.params.id, update, { new: true });
    if (!slide) return res.status(404).json({ message: 'Slide not found' });
    return res.json(slide);
  } catch (err) { next(err); }
};

// PATCH /api/slides/:id/reorder
const reorderSlide = async (req, res, next) => {
  try {
    const { direction } = req.body;
    const slide = await Slide.findById(req.params.id);
    if (!slide) return res.status(404).json({ message: 'Not found' });

    const sibling = await Slide.findOne({
      order: direction === 'up' ? { $lt: slide.order } : { $gt: slide.order }
    }).sort({ order: direction === 'up' ? -1 : 1 });

    if (sibling) {
      const tmp = slide.order;
      slide.order   = sibling.order;
      sibling.order = tmp;
      await slide.save();
      await sibling.save();
    }
    return res.json({ success: true });
  } catch (err) { next(err); }
};

// DELETE /api/slides/:id  (admin)
const deleteSlide = async (req, res, next) => {
  try {
    await Slide.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Slide deleted' });
  } catch (err) { next(err); }
};

module.exports = { uploadSlideImage, getActiveSlides, getAllSlides, createSlide, updateSlide, reorderSlide, deleteSlide };
