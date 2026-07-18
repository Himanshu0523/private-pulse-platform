// server/src/routes/temp.js
const express = require('express');
const router = express.Router();

// Mock call history (bypass auth for testing – remove in production)
router.get('/api/calls/history', (req, res) => {
  res.json({
    calls: [],
    pagination: { page: 1, totalPages: 0 },
  });
});

// Mock notifications
router.get('/api/notifications', (req, res) => {
  res.json({
    notifications: [],
    pagination: { page: 1, totalPages: 0 },
  });
});

module.exports = router;