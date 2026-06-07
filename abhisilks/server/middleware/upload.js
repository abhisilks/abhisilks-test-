const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const makeStorage = (folder) =>
  new CloudinaryStorage({
    cloudinary,
    params: async (req, file) => ({
      folder:        `abhisilks/${folder}`,
      resource_type: file.mimetype.startsWith('video/') ? 'video' : 'image',
      public_id:     `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    }),
  });

const anyImageOrVideo = (req, file, cb) => {
  const allowed = [
    'image/jpeg','image/jpg','image/png','image/webp','image/gif',
    'image/bmp','image/tiff','image/svg+xml','image/heic','image/heif',
    'video/mp4','video/webm','video/quicktime','video/avi',
  ];
  if (allowed.includes(file.mimetype)) return cb(null, true);
  cb(new Error('Unsupported file type: ' + file.mimetype));
};

const videoOnly = (req, file, cb) => {
  if (!['video/webm', 'video/mp4'].includes(file.mimetype))
    return cb(new Error('Only WebM/MP4 videos accepted'));
  cb(null, true);
};

const slideUpload       = multer({ storage: makeStorage('slides'),     limits: { fileSize: 50  * 1024 * 1024 }, fileFilter: anyImageOrVideo });
const productUpload     = multer({ storage: makeStorage('products'),   limits: { fileSize: 20  * 1024 * 1024 }, fileFilter: anyImageOrVideo });
const categoryUpload    = multer({ storage: makeStorage('categories'), limits: { fileSize: 10  * 1024 * 1024 }, fileFilter: anyImageOrVideo });
const unboxingUpload    = multer({ storage: makeStorage('unboxing'),   limits: { fileSize: 200 * 1024 * 1024 }, fileFilter: videoOnly });
const returnVideoUpload = multer({ storage: makeStorage('returns'),    limits: { fileSize: 200 * 1024 * 1024 }, fileFilter: videoOnly });

module.exports = {
  slideUpload,
  productUpload,
  categoryUpload,
  unboxingUpload,
  returnVideoUpload,
};
