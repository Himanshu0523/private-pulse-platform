const router = require('express').Router();
const auth = require('../middleware/auth.middleware');
const ctrl = require('../controllers/conversation.controller');

router.use(auth);

router.get('/', ctrl.getConversations);
router.post('/direct', ctrl.createDirectConversation);
router.get('/:conversationId', ctrl.getConversationById);
router.delete('/:conversationId', ctrl.deleteConversation);

module.exports = router;