const express = require('express');
const router = express.Router();
const pollController = require('../controllers/poll.controller');
const authMiddleware = require('../middleware/auth.middleware');

router.use(authMiddleware);

router.post('/', pollController.createPoll);
router.get('/conversation/:conversationId', pollController.getPollsByConversation);
router.get('/:pollId', pollController.getPoll);
router.post('/:pollId/vote', pollController.vote);
router.patch('/:pollId/close', pollController.closePoll);

module.exports = router;
