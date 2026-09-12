const path = require('path');

const ALLOWED_MAGIC = {
  'image/jpeg': [0xFF, 0xD8, 0xFF],
  'image/png':  [0x89, 0x50, 0x4E, 0x47],
  'image/gif':  [0x47, 0x49, 0x46],
  'image/webp': [0x52, 0x49, 0x46, 0x46], // "RIFF"
  'application/pdf': [0x25, 0x50, 0x44, 0x46], // "%PDF"
  'application/zip': [0x50, 0x4B, 0x03, 0x04], // "PK.."
};

const ALLOWED_EXTENSIONS = [
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg',
  '.mp4', '.webm', '.mov',
  '.mp3', '.wav', '.ogg',
  '.pdf', '.doc', '.docx', '.xls', '.xlsx',
  '.zip', '.rar', '.txt', '.csv', '.json',
];

/**
 * Validates uploaded file extension and magic bytes (when memory buffer is present)
 */
const validateFileContent = (req, res, next) => {
  if (!req.file) return next();

  const originalName = req.file.originalname || '';
  const ext = path.extname(originalName).toLowerCase();

  // 1. Extension check
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: `File extension '${ext}' is not permitted`,
      },
    });
  }

  // 2. Magic byte check if memory buffer is available
  if (req.file.buffer && Buffer.isBuffer(req.file.buffer) && req.file.buffer.length >= 4) {
    const magic = ALLOWED_MAGIC[req.file.mimetype];
    if (magic) {
      const match = magic.every((byte, idx) => req.file.buffer[idx] === byte);
      if (!match) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'FILE_SPOOFING_DETECTED',
            message: 'File content signature does not match declared MIME type',
          },
        });
      }
    }
  }

  next();
};

module.exports = {
  validateFileContent,
  ALLOWED_EXTENSIONS,
  ALLOWED_MAGIC,
};
