const multer = require('multer');
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const cloudinary = require('../config/cloudinary');

// Cloudinary storage — files persist across Render deploys
const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    // Determine Cloudinary resource_type from MIME
    let resource_type = 'auto';
    if (file.mimetype.startsWith('video/')) resource_type = 'video';
    else if (file.mimetype.startsWith('image/')) resource_type = 'image';

    return {
      folder: 'pulse-chat-uploads',
      resource_type,
      // Preserve the original extension for clean URLs
      public_id: `${Date.now()}-${Math.round(Math.random() * 1e9)}`,
      allowed_formats: null, // Accept all formats — filter via fileFilter below
    };
  },
});

// Allow images, videos, audio, and common document types
const ALLOWED_MIME_TYPES = [
  'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
  'video/mp4', 'video/webm', 'video/quicktime',
  'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip', 'application/x-rar-compressed',
  'text/plain',
];

const chatUpload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type "${file.mimetype}" is not allowed`));
    }
  },
});

module.exports = chatUpload;
