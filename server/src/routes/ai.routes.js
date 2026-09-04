const express = require('express');
const router = express.Router();
const aiController = require('../controllers/ai.controller');
const authMiddleware = require('../middleware/auth.middleware');

// Summarize a specific conversation
router.post('/summarize/:conversationId', authMiddleware, aiController.summarizeChat);

// Smart search across user's recent conversations
router.post('/search', authMiddleware, aiController.smartSearch);

// Smart Compose: Analyze tone + rewrite message
router.post('/compose', authMiddleware, aiController.smartCompose);

module.exports = router;
