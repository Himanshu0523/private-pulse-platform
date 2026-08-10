const WorkspaceMember = require('../models/WorkspaceMember');
const Workspace = require('../models/Workspace');

/**
 * Extracts workspaceId from:
 *   - header: x-workspace-id
 *   - route param: workspaceId
 *   - body: workspaceId
 *
 * Then verifies the user is a member of that workspace.
 * Sets req.workspace and req.membership.
 */
module.exports = async (req, res, next) => {
  try {
    const workspaceId =
      req.headers['x-workspace-id'] ||
      req.params.workspaceId ||
      req.body.workspaceId;

    if (!workspaceId) {
      return res.status(400).json({ message: 'workspaceId is required' });
    }

    const membership = await WorkspaceMember.findOne({
      workspace: workspaceId,
      user: req.user._id,
    }).populate('workspace');

    if (!membership) {
      return res.status(403).json({ message: 'You are not a member of this workspace' });
    }

    req.workspace = membership.workspace;
    req.membership = membership;
    next();
  } catch (err) {
    next(err);
  }
};