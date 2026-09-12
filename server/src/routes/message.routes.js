const router = require('express').Router();
const auth = require('../middleware/auth.middleware');
const chatUpload = require('../middleware/chatUpload.middleware');
const ctrl = require('../controllers/message.controller');
const { validateEncryptedPayload } = require('../middleware/e2e.middleware');
const { validateFileContent } = require('../middleware/fileValidation.middleware');
const { messageLimiter } = require('../middleware/rateLimiter');
const {
  validateSendMessage,
  validateEditMessage,
  validateMarkAsRead,
  validateForwardMessage,
  validateParseUrl,
} = require('../validators/message.validator');

router.use(auth);

// Named routes MUST come before /:convId to avoid wildcard clash
router.post('/',
  messageLimiter,
  chatUpload.single('file'),
  validateFileContent,
  validateEncryptedPayload,
  validateSendMessage,
  ctrl.sendMessage
);

router.put('/read', validateMarkAsRead, ctrl.markAsRead);
router.post('/parse-url-metadata', validateParseUrl, ctrl.parseUrlMetadata);
router.get('/fetch-preview', ctrl.parseUrlMetadata);
router.post('/fetch-preview', validateParseUrl, ctrl.parseUrlMetadata);

// Parameterized routes
router.get('/:convId', ctrl.getMessages);
router.delete('/:msgId', ctrl.deleteMessage);
router.put('/:msgId/edit', validateEditMessage, ctrl.editMessage);
router.put('/:msgId/pin', ctrl.togglePinMessage);
router.post('/:msgId/forward', validateForwardMessage, ctrl.forwardMessage);
router.post('/:msgId/retry-preview', ctrl.retryPreview);

module.exports = router;