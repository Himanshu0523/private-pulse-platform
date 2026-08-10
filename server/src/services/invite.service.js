const crypto = require('crypto');
const WorkspaceInvite = require('../models/WorkspaceInvite');
const WorkspaceMember = require('../models/WorkspaceMember');
const Workspace = require('../models/Workspace');
const User = require('../models/User');

/**
 * Create an invitation token for a given email.
 */
exports.createInvite = async (workspaceId, inviterId, inviteeEmail, role = 'member') => {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const invite = await WorkspaceInvite.create({
    workspace: workspaceId,
    inviter: inviterId,
    inviteeEmail: inviteeEmail.toLowerCase(),
    role,
    token,
    expiresAt,
  });
  return invite;
};

/**
 * Accept an invitation using the token.
 */
exports.acceptInvite = async (token, userId) => {
  const invite = await WorkspaceInvite.findOne({ token, status: 'pending' });
  if (!invite) throw new Error('Invalid or expired invitation token');
  if (invite.expiresAt < new Date()) {
    invite.status = 'expired';
    await invite.save();
    throw new Error('Invitation expired');
  }

  // Add user to workspace
  const existing = await WorkspaceMember.findOne({ workspace: invite.workspace, user: userId });
  if (!existing) {
    await WorkspaceMember.create({
      workspace: invite.workspace,
      user: userId,
      role: invite.role,
    });
  }

  invite.status = 'accepted';
  await invite.save();
  return Workspace.findById(invite.workspace);
};