const express = require('express');
const router = express.Router();
const multer = require('multer');
const webhookController = require('../controllers/webhook.controller');
const emailWebhookController = require('../controllers/emailWebhook.controller');
const { verifyGitHubSignature } = require('../middleware/githubAuth.middleware');
const { webhookLimiter } = require('../middleware/rateLimiter');

// Rate limit all webhook ingress to prevent denial-of-service
router.use(webhookLimiter);

// Legacy Routes (preserved for backward compatibility)
// GitHub Webhook — simple route (no signature verification, conversationId required)
router.post('/github/:conversationId', webhookController.handleGithubWebhook);

// Jira Webhook — simple route (conversationId required)
router.post('/jira/:conversationId', webhookController.handleJiraWebhook);

// GitHub Webhook — secured pipeline with explicit integrationId route (tenant isolation)
router.post('/github/:integrationId/events', verifyGitHubSignature, webhookController.handleGitHubWebhookSecured);
router.post('/github/:integrationId', verifyGitHubSignature, webhookController.handleGitHubWebhookSecured);
router.post('/github', verifyGitHubSignature, webhookController.handleGitHubWebhookSecured);

// Sentry Incident Webhook (Phase 4)
router.post('/sentry', webhookController.handleSentryWebhookSecured);

// Custom Generic Webhook Ingress (Phase 5)
router.post('/custom/:secretId', require('../controllers/customWebhook.controller').handleCustomWebhookIngress);

// Email Inbound Parse (Phase 6) — SendGrid/Postmark sends multipart/form-data
router.post('/email/inbound', multer().none(), emailWebhookController.handleInboundEmail);

module.exports = router;


