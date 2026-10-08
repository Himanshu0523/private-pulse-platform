const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const controller = require('../controllers/githubAuth.controller');

router.get('/github/auth-url', authMiddleware, controller.getAuthUrl);
router.get('/github/callback', controller.handleCallback);
router.post('/github/callback', controller.handleCallback);
router.post('/github/webhook-subscribe', authMiddleware, controller.subscribeWebhooks);
router.delete('/github/disconnect', authMiddleware, controller.disconnect);

module.exports = router;
