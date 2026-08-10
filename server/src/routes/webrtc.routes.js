const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const webrtcController = require('../controllers/webrtc.controller');

router.get('/ice-servers', authMiddleware, webrtcController.getIceServers);

module.exports = router;