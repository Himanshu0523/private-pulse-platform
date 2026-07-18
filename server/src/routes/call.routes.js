const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const callController = require('../controllers/call.controller');

router.use(authMiddleware);

router.get('/history', callController.getCallHistory);
router.get('/:callId', callController.getCallDetails);

module.exports = router;