const { createEvent } = require('./base');

module.exports = {
  MessageCreated: (workspaceId, actorId, payload) =>
    createEvent('MessageCreated', workspaceId, actorId, payload),

  MessageUpdated: (workspaceId, actorId, payload) =>
    createEvent('MessageUpdated', workspaceId, actorId, payload),

  MessageDeleted: (workspaceId, actorId, payload) =>
    createEvent('MessageDeleted', workspaceId, actorId, payload),

  MessagePinned: (workspaceId, actorId, payload) =>
    createEvent('MessagePinned', workspaceId, actorId, payload),

  ReactionAdded: (workspaceId, actorId, payload) =>
    createEvent('ReactionAdded', workspaceId, actorId, payload),

  ReactionRemoved: (workspaceId, actorId, payload) =>
    createEvent('ReactionRemoved', workspaceId, actorId, payload),

  TypingStarted: (workspaceId, actorId, payload) =>
    createEvent('TypingStarted', workspaceId, actorId, payload),

  TypingStopped: (workspaceId, actorId, payload) =>
    createEvent('TypingStopped', workspaceId, actorId, payload),
};
