const workspaceController = require('./interfaces/workspace.controller');
const workspaceRoutes = require('./interfaces/workspace.routes');
const Workspace = require('../../models/Workspace');
const WorkspaceMember = require('../../models/WorkspaceMember');

module.exports = {
  interfaces: {
    workspaceController,
    workspaceRoutes,
  },
  infrastructure: {
    workspaceModel: Workspace,
    workspaceMemberModel: WorkspaceMember,
  },
};
