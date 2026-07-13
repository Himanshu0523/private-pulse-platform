const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const messageController = require('../controllers/message.controller');

router.use(authMiddleware);

router.get('/:conversationId', messageController.getMessages);
router.post('/', messageController.sendMessage); // optional HTTP send
router.put('/edit', messageController.editMessage);
router.delete('/:messageId', messageController.deleteMessage);
router.patch('/reaction', messageController.toggleReaction);

module.exports = router;