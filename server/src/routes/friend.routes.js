const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const friendController = require('../controllers/friend.controller');

// All routes require authentication
router.use(authMiddleware);

// Friend request actions
router.post('/request', friendController.sendFriendRequest);
router.post('/accept', friendController.acceptFriendRequest);
router.post('/reject', friendController.rejectFriendRequest);
router.post('/cancel', friendController.cancelRequest);
router.delete('/remove', friendController.removeFriend);

// Block / unblock
router.post('/block', friendController.blockUser);
router.post('/unblock', friendController.unblockUser);
router.get('/blocked', friendController.getBlockedUsers);

// Recommendations (friends-of-friends)
router.get('/recommendations', friendController.getRecommendations);

// List friends & incoming requests
router.get('/', friendController.getFriends);
router.get('/requests', friendController.getFriendRequests);

module.exports = router;