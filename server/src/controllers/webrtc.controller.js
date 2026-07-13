// controllers/webrtc.controller.js
const crypto = require('crypto');

// Use environment variables for TURN credentials
const TURN_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { username: process.env.TURN_USERNAME  },
    { credential: process.env.TURN_PASSWORD }
    // Add your own TURN server if available
    // {
    //   urls: 'turn:your-turn-server.com:3478',
    //   username: process.env.TURN_USERNAME,
    //   credential: process.env.TURN_PASSWORD,
    // },
  ],
};


exports.getIceServers = (req, res) => {
  const config = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
    ],
  };
  // Add TURN if configured
  if (process.env.TURN_URL) {
    config.iceServers.push({
      urls: `turn:${process.env.TURN_URL}`,
      username: process.env.TURN_USERNAME,
      credential: process.env.TURN_PASSWORD,
    });
  }
  res.json({ success: true, config });
};