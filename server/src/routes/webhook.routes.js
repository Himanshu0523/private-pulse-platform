const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhook.controller');

// GitHub Webhook Endpoint
router.post('/github/:conversationId', webhookController.handleGithubWebhook);

// Jira Webhook Endpoint
router.post('/jira/:conversationId', webhookController.handleJiraWebhook);

module.exports = router;
