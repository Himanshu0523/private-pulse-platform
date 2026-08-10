const express = require('express');
const router = express.Router({ mergeParams: true });
const threadController = require('../controllers/thread.controller');
const authMiddleware = require('../middleware/auth.middleware');
// all routes require authentication
router.use(authMiddleware);

// create a reply inside a thread 
router.post('/', threadController.createReply);

// fetch paginated thread replies
router.get('/', threadController.getReplies);

// Return the root message with thread metadata
router.get('/info', threadController.getThreadInfo);

// Mark all replies as read for current user
router.patch('/read', threadController.markThreadRead);


module.exports = router;