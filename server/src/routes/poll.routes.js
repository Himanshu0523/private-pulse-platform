const express = require('express');
const router = express.Router();
const pollController = require('../controllers/poll.controller');
const authMiddleware = require('../middleware/auth.middleware');
const {
  validateCreatePoll,
  validateVotePoll,
  validatePollId,
} = require('../validators/poll.validator');

router.use(authMiddleware);

router.post('/', validateCreatePoll, pollController.createPoll);
router.get('/conversation/:conversationId', pollController.getPollsByConversation);
router.get('/:pollId', validatePollId, pollController.getPoll);
router.post('/:pollId/vote', validatePollId, validateVotePoll, pollController.vote);
router.patch('/:pollId/close', validatePollId, pollController.closePoll);

module.exports = router;
