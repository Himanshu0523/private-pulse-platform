/**
 * Pulse Platform — Role-Based Access Control (RBAC) & Permission Middleware
 * Enforces hierarchical role checks and granular permission validations
 * on workspace-scoped routes.
 */

const ROLE_HIERARCHY = {
  owner: 5,
  admin: 4,
  moderator: 3,
  member: 2,
  guest: 1
};

const DEFAULT_ROLE_PERMISSIONS = {
  owner: ['*'],
  admin: [
    'workspace.read', 'workspace.update',
    'member.invite', 'member.remove', 'member.role.update',
    'room.create', 'room.update', 'room.delete',
    'message.create', 'message.update', 'message.delete',
    'file.upload', 'file.delete',
    'call.start', 'call.manage',
    'integration.manage', 'knowledge.manage'
  ],
  moderator: [
    'workspace.read',
    'member.invite',
    'room.create', 'room.update',
    'message.create', 'message.update', 'message.delete',
    'file.upload', 'file.delete',
    'call.start', 'call.manage',
    'knowledge.manage'
  ],
  member: [
    'workspace.read',
    'member.invite',
    'room.create',
    'message.create', 'message.update',
    'file.upload',
    'call.start'
  ],
  guest: [
    'workspace.read',
    'message.create',
    'file.upload'
  ]
};

/**
 * Enforce minimum role in workspace
 * @param {string} requiredRole - 'owner' | 'admin' | 'moderator' | 'member' | 'guest'
 */
const requireRole = (requiredRole) => (req, res, next) => {
  if (!req.membership) {
    return res.status(403).json({ message: 'Workspace membership not verified' });
  }

  const userRoleLevel = ROLE_HIERARCHY[req.membership.role] || 0;
  const requiredLevel = ROLE_HIERARCHY[requiredRole] || 0;

  if (userRoleLevel < requiredLevel) {
    return res.status(403).json({ 
      message: `Access denied. Requires at least '${requiredRole}' role. Current: '${req.membership.role}'` 
    });
  }

  next();
};

/**
 * Enforce granular permission
 * @param {string} requiredPermission - e.g. 'room.create', 'integration.manage'
 */
const requirePermission = (requiredPermission) => (req, res, next) => {
  if (!req.membership) {
    return res.status(403).json({ message: 'Workspace membership not verified' });
  }

  const role = req.membership.role;
  const rolePermissions = DEFAULT_ROLE_PERMISSIONS[role] || [];
  const customPermissions = req.membership.permissions || [];

  const hasPermission = 
    rolePermissions.includes('*') ||
    rolePermissions.includes(requiredPermission) ||
    customPermissions.includes(requiredPermission);

  if (!hasPermission) {
    return res.status(403).json({ 
      message: `Access denied. Missing permission: '${requiredPermission}'` 
    });
  }

  next();
};

module.exports = requireRole;
module.exports.requireRole = requireRole;
module.exports.requirePermission = requirePermission;
module.exports.ROLE_HIERARCHY = ROLE_HIERARCHY;
module.exports.DEFAULT_ROLE_PERMISSIONS = DEFAULT_ROLE_PERMISSIONS;