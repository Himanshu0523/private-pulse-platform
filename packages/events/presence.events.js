const { createEvent } = require('./base');

module.exports = {
  UserOnline: (workspaceId, actorId, payload) =>
    createEvent('UserOnline', workspaceId, actorId, payload),

  UserOffline: (workspaceId, actorId, payload) =>
    createEvent('UserOffline', workspaceId, actorId, payload),

  UserStatusChanged: (workspaceId, actorId, payload) =>
    createEvent('UserStatusChanged', workspaceId, actorId, payload),

  CustomStatusUpdated: (workspaceId, actorId, payload) =>
    createEvent('CustomStatusUpdated', workspaceId, actorId, payload),
};
