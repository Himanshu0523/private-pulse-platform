const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const upload = require('../middleware/upload.middleware'); // same as user avatar upload
const groupController = require('../controllers/group.controller');

router.use(authMiddleware);

router.post('/', groupController.createGroup);
router.put('/:conversationId/rename', groupController.renameGroup);
router.put('/:conversationId/avatar', upload.single('avatar'), groupController.updateGroupAvatar);
router.post('/:conversationId/invite', groupController.inviteMember);
router.delete('/:conversationId/members/:userId', groupController.kickMember);
router.post('/:conversationId/leave', groupController.leaveGroup);
router.put('/:conversationId/role/:userId', groupController.updateAdminRole);
router.get('/:conversationId/members', groupController.getGroupMembers);

module.exports = router;