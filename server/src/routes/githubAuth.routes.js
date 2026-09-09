const express = require('express');
const router = express.Router();
const controller = require('../controllers/githubAuth.controller');

router.get('/github/auth-url', controller.getAuthUrl);
router.get('/github/callback', controller.handleCallback);
router.post('/github/callback', controller.handleCallback);

module.exports = router;
