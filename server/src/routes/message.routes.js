const router = require('express').Router();
const auth = require('../middleware/auth.middleware');
const chatUpload = require('../middleware/chatUpload.middleware'); // multer middleware for chat file uploads
const ctrl = require('../controllers/message.controller');
const { validateEncryptedPayload } = require('../middleware/e2e.middleware');

router.use(auth);

// Named routes MUST come before /:convId to avoid being caught by the wildcard
router.post('/', chatUpload.single('file'), validateEncryptedPayload, ctrl.sendMessage);
router.put('/read', ctrl.markAsRead);
router.post('/parse-url-metadata', ctrl.parseUrlMetadata);
router.get('/fetch-preview', ctrl.parseUrlMetadata);
router.post('/fetch-preview', ctrl.parseUrlMetadata);

// Parameterized routes
router.get('/:convId', ctrl.getMessages);
router.delete('/:msgId', ctrl.deleteMessage);
router.put('/:msgId/edit', ctrl.editMessage); // Edit a text message
router.put('/:msgId/pin', ctrl.togglePinMessage); // Pin or unpin a message
router.post('/:msgId/forward', ctrl.forwardMessage); // Forward a message to another chat
router.post('/:msgId/retry-preview', ctrl.retryPreview);

module.exports = router;