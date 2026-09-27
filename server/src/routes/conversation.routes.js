const router = require('express').Router();
const auth = require('../middleware/auth.middleware');
const ctrl = require('../controllers/conversation.controller');
const { validateObjectId } = require('../validators/objectId.validator');
const {
  validateCreateDirectConversation,
  validateUpdateConversationSettings,
  validateExportChatQuery,
} = require('../validators/conversation.validator');

router.use(auth);

router.get('/', ctrl.getConversations);
router.post('/direct', validateCreateDirectConversation, ctrl.createDirectConversation);
router.get('/:conversationId', validateObjectId('conversationId'), ctrl.getConversationById);
router.patch(
  '/:conversationId/settings',
  validateObjectId('conversationId'),
  validateUpdateConversationSettings,
  ctrl.updateConversationSettings
);
router.post('/:conversationId/clear', validateObjectId('conversationId'), ctrl.clearChatHistory);
router.get(
  '/:conversationId/export',
  validateObjectId('conversationId'),
  validateExportChatQuery,
  ctrl.exportChat
);
router.delete('/:conversationId', validateObjectId('conversationId'), ctrl.deleteConversation);

module.exports = router;