const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhook.controller');
const { verifyGitHubSignature } = require('../middleware/githubAuth.middleware');

// ─── Legacy Routes (preserved for backward compatibility) ──────────────────
// GitHub Webhook — simple route (no signature verification, conversationId required)
router.post('/github/:conversationId', webhookController.handleGithubWebhook);

// Jira Webhook — simple route (conversationId required)
router.post('/jira/:conversationId', webhookController.handleJiraWebhook);

// ─── Secured Pipeline Routes (Phase 1-2) ──────────────────────────────────
// GitHub Webhook — secured pipeline (workspace resolved from payload/installation ID)
// Requires: HMAC-SHA256 signature verification via x-hub-signature-256
router.post('/github', verifyGitHubSignature, webhookController.handleGitHubWebhookSecured);

module.exports = router;
