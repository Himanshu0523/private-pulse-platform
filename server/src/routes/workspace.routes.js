const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const workspaceMiddleware = require('../middleware/workspace.middleware');
const { requireRole, requirePermission } = require('../middleware/permission.middleware');
const workspaceService = require('../services/workspace.service');
const inviteService = require('../services/invite.service');
const WorkspaceMember = require('../models/WorkspaceMember');
const { blindSearch } = require('../controllers/search.controller');
const {
  validateCreateWorkspace,
  validateUpdateWorkspace,
  validateUpdateMemberRole,
  validateCreateInvite,
  validateAcceptInvite,
  validateWorkspaceSearch,
} = require('../validators/workspace.validator');
const { searchLimiter } = require('../middleware/rateLimiter');

// All routes require authentication
router.use(authMiddleware);

// --- Workspace CRUD ---

// Create a new workspace
router.post('/', validateCreateWorkspace, async (req, res, next) => {
  try {
    const { name, logo } = req.body;
    const workspace = await workspaceService.createWorkspace(req.user._id, { name, logo });
    res.status(201).json({ workspace });
  } catch (err) {
    next(err);
  }
});

// List user's workspaces
router.get('/', async (req, res, next) => {
  try {
    const workspaces = await workspaceService.getUserWorkspaces(req.user._id);
    res.json({ workspaces });
  } catch (err) {
    next(err);
  }
});

// Accept invite (must precede /:slug to avoid collision)
router.post('/invites/accept', validateAcceptInvite, async (req, res, next) => {
  try {
    const { token } = req.body;
    const workspace = await inviteService.acceptInvite(token, req.user._id);
    res.json({ workspace });
  } catch (err) {
    next(err);
  }
});

// Get workspace by slug (public info)
router.get('/:slug', async (req, res, next) => {
  try {
    const workspace = await workspaceService.getWorkspaceBySlug(req.params.slug);
    if (!workspace) return res.status(404).json({ message: 'Workspace not found' });
    res.json({ workspace });
  } catch (err) {
    next(err);
  }
});

// Update workspace (requires workspace.update permission)
router.put('/:workspaceId', workspaceMiddleware, requirePermission('workspace.update'), validateUpdateWorkspace, async (req, res, next) => {
  try {
    const updates = req.body;
    const allowedFields = ['name', 'logo', 'settings'];
    const filtered = {};
    allowedFields.forEach(field => {
      if (updates[field] !== undefined) filtered[field] = updates[field];
    });
    const workspace = await workspaceService.updateWorkspace(req.params.workspaceId, filtered);
    res.json({ workspace });
  } catch (err) {
    next(err);
  }
});

// Delete workspace (only owner)
router.delete('/:workspaceId', workspaceMiddleware, requireRole('owner'), async (req, res, next) => {
  try {
    if (req.workspace.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Only the workspace owner can delete it' });
    }
    await workspaceService.deleteWorkspace(req.params.workspaceId);
    res.json({ message: 'Workspace deleted' });
  } catch (err) {
    next(err);
  }
});

// --- Members ---
router.get('/:workspaceId/members', workspaceMiddleware, async (req, res, next) => {
  try {
    const members = await WorkspaceMember.find({ workspace: req.workspace._id })
      .populate('user', 'displayName email avatar');
    res.json({ members });
  } catch (err) {
    next(err);
  }
});

// Change member role (requires member.role.update permission)
router.put('/:workspaceId/members/:memberId', workspaceMiddleware, requirePermission('member.role.update'), validateUpdateMemberRole, async (req, res, next) => {
  try {
    const { role } = req.body;
    const member = await WorkspaceMember.findOneAndUpdate(
      { _id: req.params.memberId, workspace: req.workspace._id },
      { role },
      { returnDocument: 'after' }
    );
    res.json({ member });
  } catch (err) {
    next(err);
  }
});

// Remove member (admin/permission or self leave)
router.delete('/:workspaceId/members/:memberId', workspaceMiddleware, async (req, res, next) => {
  try {
    const isSelf = req.params.memberId === req.user._id.toString();
    const canRemove = req.membership.role === 'owner' || req.membership.role === 'admin';
    if (!canRemove && !isSelf) {
      return res.status(403).json({ message: 'Unauthorized to remove this member' });
    }
    await WorkspaceMember.findOneAndDelete({ _id: req.params.memberId, workspace: req.workspace._id });
    res.json({ message: 'Member removed' });
  } catch (err) {
    next(err);
  }
});

// --- Invites ---
router.post('/:workspaceId/invites', workspaceMiddleware, requirePermission('member.invite'), validateCreateInvite, async (req, res, next) => {
  try {
    const { email, role } = req.body;
    const invite = await inviteService.createInvite(req.workspace._id, req.user._id, email, role);
    res.status(201).json({ invite });
  } catch (err) {
    next(err);
  }
});

// --- Blind Index Search ---
router.post('/:workspaceId/search', searchLimiter, validateWorkspaceSearch, blindSearch);

module.exports = router;