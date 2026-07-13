const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const conversationController = require('../controllers/conversation.controller');

router.use(authMiddleware);

router.get('/', conversationController.getConversations);
router.post('/', conversationController.getOrCreateConversation);

module.exports = router;