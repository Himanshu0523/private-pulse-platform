const { createEvent } = require('./base');

module.exports = {
  WorkspaceCreated: (workspaceId, actorId, payload) =>
    createEvent('WorkspaceCreated', workspaceId, actorId, payload),

  WorkspaceUpdated: (workspaceId, actorId, payload) =>
    createEvent('WorkspaceUpdated', workspaceId, actorId, payload),

  MemberAdded: (workspaceId, actorId, payload) =>
    createEvent('MemberAdded', workspaceId, actorId, payload),

  MemberRemoved: (workspaceId, actorId, payload) =>
    createEvent('MemberRemoved', workspaceId, actorId, payload),

  MemberRoleChanged: (workspaceId, actorId, payload) =>
    createEvent('MemberRoleChanged', workspaceId, actorId, payload),
};
