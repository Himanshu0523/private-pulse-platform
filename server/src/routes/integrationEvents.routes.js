const express = require('express');
const router = express.Router();
const eventsController = require('../controllers/integrationEvents.controller');

// Integration event message queries
router.get('/events/:messageId', eventsController.getEventMessage);
router.get('/events', eventsController.listEvents);

module.exports = router;
