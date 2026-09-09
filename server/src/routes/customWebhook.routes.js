const express = require('express');
const router = express.Router();
const controller = require('../controllers/customWebhook.controller');

router.post('/custom-webhooks', controller.createCustomWebhook);
router.post('/custom-webhooks/:id/rotate', controller.rotateCustomWebhookSecret);
router.delete('/custom-webhooks/:id', controller.revokeCustomWebhook);

module.exports = router;
