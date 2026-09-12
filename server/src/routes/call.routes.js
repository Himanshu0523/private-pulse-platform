const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const callController = require('../controllers/call.controller');
const {
  validateCallId,
  validateCallHistoryQuery,
} = require('../validators/call.validator');

router.use(authMiddleware);

router.get('/history', validateCallHistoryQuery, callController.getCallHistory);
router.get('/:callId', validateCallId, callController.getCallDetails);

module.exports = router;