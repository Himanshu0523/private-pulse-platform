const express = require('express');
const router = express.Router();
const groupController = require('../controllers/group.controller');
const authMiddleware = require('../middleware/auth.middleware');

// Protect all routes
router.use(authMiddleware);

// Routes mapped to functions defined in group.controller.js
router.post('/', groupController.createGroup);
router.put('/:conversationId/rename', groupController.renameGroup);
router.post('/:conversationId/invite', groupController.inviteMember);
router.delete('/:conversationId/members/:userId', groupController.kickMember);
router.post('/:conversationId/leave', groupController.leaveGroup);
router.put('/:conversationId/role/:userId', groupController.updateAdminRole);
router.get('/:conversationId/members', groupController.getGroupMembers);

// If you want to support avatars, ensure this function exists in your controller!
// router.put('/:conversationId/avatar', groupController.uploadGroupAvatar);

module.exports = router;