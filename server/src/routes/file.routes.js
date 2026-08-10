const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const fileController = require('../controllers/file.controller');

router.use(authMiddleware);

// New upload flow: get URL, then confirm after upload
router.post('/upload-url', fileController.getUploadUrl);
router.post('/confirm-upload', fileController.confirmUpload);

// Download/Preview: return URLs
router.get('/:fileId/download-url', fileController.getDownloadUrl);
router.get('/:fileId/preview-url', fileController.getPreviewUrl);

// Delete
router.delete('/:fileId', fileController.deleteFile);

// List
router.get('/my-files', fileController.getMyFiles);
router.get('/conversation/:conversationId', fileController.listFiles);

module.exports = router;