const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const fileController = require('../controllers/file.controller');

router.use(authMiddleware);

router.post('/upload', fileController.uploadFile); // ?conversationId=...&socketId=...
router.get('/:fileId/download', fileController.downloadFile);
router.get('/:fileId/preview', fileController.previewFile);
router.delete('/:fileId', fileController.deleteFile);
router.get('/conversation/:conversationId', fileController.listFiles);

module.exports = router;