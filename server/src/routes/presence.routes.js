const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const presenceController = require('../controllers/presence.controller');

router.use(authMiddleware);

router.get('/:userId', presenceController.getUserPresence);
router.post('/friends', presenceController.getFriendsPresence);

module.exports = router;