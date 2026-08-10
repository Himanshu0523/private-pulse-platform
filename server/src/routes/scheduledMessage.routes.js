const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth.middleware');
const controller = require('../controllers/scheduledMessage.controller');

router.use(auth);

// Create scheduled message
router.post('/schedule', controller.createScheduledMessage);

// Get current user's scheduled messages
router.get('/scheduled', controller.getScheduledMessages);

// Get scheduled messages for a specific conversation
router.get('/scheduled/:conversationId', controller.getConversationScheduledMessages);

// Update a scheduled message
router.patch('/scheduled/:id', controller.updateScheduledMessage);

// Cancel (delete) a scheduled message
router.delete('/scheduled/:id', controller.cancelScheduledMessage);

module.exports = router;