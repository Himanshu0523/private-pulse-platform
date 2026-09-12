const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const friendController = require('../controllers/friend.controller');
const {
  validateSendRequest,
  validateRequestId,
  validateRemoveFriend,
  validateBlockUser,
} = require('../validators/friend.validator');

// All routes require authentication
router.use(authMiddleware);

// Friend request actions
router.post('/request', validateSendRequest, friendController.sendFriendRequest);
router.post('/accept', validateRequestId, friendController.acceptFriendRequest);
router.post('/reject', validateRequestId, friendController.rejectFriendRequest);
router.post('/cancel', validateRequestId, friendController.cancelRequest);
router.delete('/remove', validateRemoveFriend, friendController.removeFriend);

// Block / unblock
router.post('/block', validateBlockUser, friendController.blockUser);
router.post('/unblock', validateBlockUser, friendController.unblockUser);
router.get('/blocked', friendController.getBlockedUsers);

// Recommendations (friends-of-friends)
router.get('/recommendations', friendController.getRecommendations);

// List friends, incoming requests & sent requests
router.get('/requests', friendController.getFriendRequests);
router.get('/sent', friendController.getSentRequests);
router.get('/', friendController.getFriends);

module.exports = router;