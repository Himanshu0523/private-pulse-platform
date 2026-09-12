const { createEvent } = require('./base');

module.exports = {
  CallStarted: (workspaceId, actorId, payload) =>
    createEvent('CallStarted', workspaceId, actorId, payload),

  CallEnded: (workspaceId, actorId, payload) =>
    createEvent('CallEnded', workspaceId, actorId, payload),

  ParticipantJoined: (workspaceId, actorId, payload) =>
    createEvent('ParticipantJoined', workspaceId, actorId, payload),

  ParticipantLeft: (workspaceId, actorId, payload) =>
    createEvent('ParticipantLeft', workspaceId, actorId, payload),

  ScreenShareStarted: (workspaceId, actorId, payload) =>
    createEvent('ScreenShareStarted', workspaceId, actorId, payload),

  ScreenShareStopped: (workspaceId, actorId, payload) =>
    createEvent('ScreenShareStopped', workspaceId, actorId, payload),
};
