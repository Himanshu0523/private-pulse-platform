const express = require('express');
const router = express.Router();
const roomCtrl = require('../controllers/room.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { hostOnly } = require('../middleware/hostOnly');


router.use(authMiddleware);

router.put('/:roomCode', authMiddleware, hostOnly, roomCtrl.updateRoomSettings);

// Instant meeting
router.post('/instant', roomCtrl.createInstantRoom);

// Personal room
router.get('/personal', roomCtrl.getOrCreatePersonalRoom);

// Join by code
router.post('/join', roomCtrl.joinRoom);

// Get room details
router.get('/:roomCode', roomCtrl.getRoom);

// Leave
router.post('/:roomCode/leave', roomCtrl.leaveRoom);

// Host controls (update settings)
router.put('/:roomCode', roomCtrl.updateRoomSettings);

// Future host-only actions:
// router.post('/:roomCode/mute-all', authMiddleware, hostOnly, roomCtrl.muteAllParticipants);

module.exports = router;