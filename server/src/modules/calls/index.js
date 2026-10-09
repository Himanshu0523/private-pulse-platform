const callController = require('./interfaces/call.controller');
const webrtcController = require('./interfaces/webrtc.controller');
const callRoutes = require('./interfaces/call.routes');
const Call = require('../../models/Call');
const Room = require('../../models/Room');

module.exports = {
  interfaces: {
    callController,
    webrtcController,
    callRoutes,
  },
  infrastructure: {
    callModel: Call,
    roomModel: Room,
  },
};
