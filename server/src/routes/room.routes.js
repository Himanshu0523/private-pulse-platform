const express = require('express');
const router = express.Router();
const roomCtrl = require('../controllers/room.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { hostOnly } = require('../middleware/hostOnly');
const {
  validateJoinRoom,
  validateUpdateRoomSettings,
  validateInstantRoom,
} = require('../validators/room.validator');

router.use(authMiddleware);

// Instant meeting
router.post('/instant', validateInstantRoom, roomCtrl.createInstantRoom);

// Personal room
router.get('/personal', roomCtrl.getOrCreatePersonalRoom);

// Join by code
router.post('/join', validateJoinRoom, roomCtrl.joinRoom);

// Get room details
router.get('/:roomCode', roomCtrl.getRoom);

// Leave
router.post('/:roomCode/leave', roomCtrl.leaveRoom);

// Host controls (update settings)
router.put('/:roomCode', hostOnly, validateUpdateRoomSettings, roomCtrl.updateRoomSettings);

module.exports = router;