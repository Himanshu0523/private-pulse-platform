const router = require('express').Router();
const auth = require('../middleware/auth.middleware');
const chatUpload = require('../middleware/chatUpload.middleware'); // multer middleware for chat file uploads
const ctrl = require('../controllers/message.controller');

router.use(auth);

router.post('/', chatUpload.single('file'), ctrl.sendMessage);
router.get('/:convId', ctrl.getMessages);
router.put('/read', ctrl.markAsRead);
router.delete('/:msgId', ctrl.deleteMessage);

router.put('/:msgId/edit', ctrl.editMessage); // Edit a text message
router.put('/:msgId/pin', ctrl.togglePinMessage); // Pin or unpin a message
router.post('/:msgId/forward', ctrl.forwardMessage); // Forward a message to another chat

module.exports = router;