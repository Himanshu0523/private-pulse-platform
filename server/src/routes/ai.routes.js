const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { aiLimiter } = require('../middleware/rateLimiter');
const {
  validateSmartSearch,
  validateSmartCompose,
  validateAiConversationParam,
  validateAiMessageParam,
} = require('../validators/ai.validator');

router.use(authMiddleware);

// Summarize a specific conversation
router.post('/summarize/:conversationId', aiLimiter, validateAiConversationParam, aiController.summarizeChat);

// Smart search across user's recent conversations
router.post('/search', aiLimiter, validateSmartSearch, aiController.smartSearch);

// Smart Compose: Analyze tone + rewrite message
router.post('/compose', aiLimiter, validateSmartCompose, aiController.smartCompose);

// Smart Replies: Generate context-aware quick reply options
router.post('/messages/:messageId/smart-replies', aiLimiter, validateAiMessageParam, aiController.getSmartReplies);

module.exports = router;
