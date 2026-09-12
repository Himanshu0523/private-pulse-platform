const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const fileController = require('../controllers/file.controller');
const chatUpload = require('../middleware/chatUpload.middleware');
const { validateFileContent } = require('../middleware/fileValidation.middleware');
const { fileLimiter } = require('../middleware/rateLimiter');
const {
  validateUploadFile,
  validateGetUploadUrl,
  validateConfirmUpload,
  validateFileId,
} = require('../validators/file.validator');

router.use(authMiddleware);

// Direct upload
router.post('/upload',
  fileLimiter,
  chatUpload.single('file'),
  validateFileContent,
  validateUploadFile,
  fileController.uploadFile
);

// Presigned upload URL flow
router.post('/upload-url', fileLimiter, validateGetUploadUrl, fileController.getUploadUrl);
router.post('/confirm-upload', validateConfirmUpload, fileController.confirmUpload);

// Download/Preview
router.get('/:fileId/download-url', validateFileId, fileController.getDownloadUrl);
router.get('/:fileId/preview-url', validateFileId, fileController.getPreviewUrl);

// Delete
router.delete('/:fileId', validateFileId, fileController.deleteFile);

// List
router.get('/my-files', fileController.getMyFiles);
router.get('/conversation/:conversationId', fileController.listFiles);

module.exports = router;