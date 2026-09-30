const Room = require('../models/Room');
const crypto = require('crypto');

// Generate unique 8-char uppercase code
const generateRoomCode = () => crypto.randomBytes(4).toString('hex').toUpperCase();

// 1. Create Instant Room
exports.createInstantRoom = async (req, res) => {
  try {
    const { title, settings, maxParticipants } = req.body || {};
    const roomCode = generateRoomCode();
    const defaultSettings = {
      allowScreenShare: true,
      allowWhiteboard: true,
      allowChat: true,
      locked: false,
      muteOnEntry: false,
      videoOffOnEntry: false,
      waitingRoom: false,
      passcode: '',
    };

    const room = await Room.create({
      roomCode,
      title: title?.trim() || `${req.user.displayName || 'Instant'}'s Meeting`,
      type: 'instant',
      host: req.user._id,
      participants: [{ user: req.user._id }],
      maxParticipants: maxParticipants || 50,
      settings: { ...defaultSettings, ...settings },
    });
    res.status(201).json({ message: 'Instant room created', room });
  } catch (error) {
    console.error('Create Instant Room Error:', error);
    res.status(500).json({ message: 'Failed to create room' });
  }
};

// 2. Create / Get Personal Room
// A user can have only one personal room (permanent). If it exists, return it; else create.
exports.getOrCreatePersonalRoom = async (req, res) => {
  try {
    let room = await Room.findOne({ type: 'personal', owner: req.user._id, isActive: true });
    if (!room) {
      const roomCode = generateRoomCode();
      room = await Room.create({
        roomCode,
        title: `${req.user.displayName || 'User'}'s Personal Room`,
        type: 'personal',
        host: req.user._id,
        owner: req.user._id,
        participants: [{ user: req.user._id }],
        maxParticipants: 100,  // personal rooms can be larger
      });
      return res.status(201).json({ message: 'Personal room created', room });
    }
    res.status(200).json({ message: 'Personal room already exists', room });
  } catch (error) {
    console.error('Personal Room Error:', error);
    res.status(500).json({ message: 'Failed to get personal room' });
  }
};

// 3. Join a Room (by code)
exports.joinRoom = async (req, res) => {
  try {
    const { roomCode, passcode } = req.body;
    if (!roomCode) return res.status(400).json({ message: 'Room code is required' });

    const room = await Room.findOne({ roomCode: roomCode.toUpperCase(), isActive: true });
    if (!room) return res.status(404).json({ message: 'Active room not found' });

    // Check if room is locked by host
    if (room.settings.locked && room.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Room is locked by the host' });
    }

    // Check passcode if host set one and user is not host
    if (
      room.settings?.passcode &&
      room.settings.passcode.trim() !== '' &&
      room.host.toString() !== req.user._id.toString()
    ) {
      if (!passcode || passcode.trim() !== room.settings.passcode.trim()) {
        return res.status(401).json({ message: 'Passcode required or incorrect passcode', passcodeRequired: true });
      }
    }

    // Check participant limit
    if (room.participants.length >= room.maxParticipants) {
      return res.status(403).json({ message: 'Room is full' });
    }

    // Check if already in room
    const alreadyJoined = room.participants.some(p => p.user.toString() === req.user._id.toString());
    if (!alreadyJoined) {
      room.participants.push({ user: req.user._id });
      await room.save();
    }

    res.status(200).json({ message: 'Joined room successfully', room });
  } catch (error) {
    console.error('Join Room Error:', error);
    res.status(500).json({ message: 'Failed to join room' });
  }
};

// 4. Get Room Details 
exports.getRoom = async (req, res) => {
  try {
    const { roomCode } = req.params;
    const room = await Room.findOne({ roomCode: roomCode.toUpperCase() })
      .populate('host', 'displayName email avatar')
      .populate('participants.user', 'displayName email avatar');

    if (!room) return res.status(404).json({ message: 'Room not found' });
    res.status(200).json(room);
  } catch (error) {
    console.error('Get Room Error:', error);
    res.status(500).json({ message: 'Failed to retrieve room' });
  }
};

// 5. Leave Room 
exports.leaveRoom = async (req, res) => {
  try {
    const { roomCode } = req.params;
    const room = await Room.findOne({ roomCode: roomCode.toUpperCase() });
    if (!room) return res.status(404).json({ message: 'Room not found' });

    room.participants = room.participants.filter(p => p.user.toString() !== req.user._id.toString());

    if (room.host.toString() === req.user._id.toString() && room.type !== 'personal') {
      room.isActive = false;
    }
    if (room.type === 'personal' && room.owner.toString() === req.user._id.toString()) {
      if (room.participants.length > 0) {
        room.host = room.participants[0].user;
      } else {
        room.isActive = false; 
      }
    }

    await room.save();
    res.status(200).json({ message: 'Left room successfully' });
  } catch (error) {
    console.error('Leave Room Error:', error);
    res.status(500).json({ message: 'Failed to leave room' });
  }
};



exports.updateRoomSettings = async (req, res) => {
  const room = req.room;
  const oldSettings = { ...room.settings }; 

  const allowedFields = ['maxParticipants', 'settings'];
  for (const key of Object.keys(req.body)) {
    if (allowedFields.includes(key)) {
      if (key === 'settings') {
        room.settings = { ...room.settings, ...req.body.settings };
      } else {
        room[key] = req.body[key];
      }
    }
  }

  await room.save();

  // Build a diff of what actually changed
  const updatedSettings = {};
  if (req.body.settings) {
    for (const [key, value] of Object.entries(req.body.settings)) {
      if (room.settings[key] !== oldSettings[key]) {
        updatedSettings[key] = value;
      }
    }
  }

  // Broadcast to all other participants in the socket room
  if (Object.keys(updatedSettings).length > 0) {
    const io = req.app.get('io');
    io.to(room.roomCode).emit('room-settings-updated', updatedSettings);
  }

  res.status(200).json({
    message: 'Room settings updated',
    room, 
  });
};