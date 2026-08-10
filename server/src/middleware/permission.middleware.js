/**
 * Requires a certain role for the current workspace membership.
 * Must be used after workspace.middleware.
 *
 * Usage: router.post('/update', requireRole('admin'), handler)
 */
module.exports = (requiredRole) => (req, res, next) => {
  if (!req.membership) {
    return res.status(403).json({ message: 'Workspace membership not verified' });
  }
  if (req.membership.role !== requiredRole) {
    return res.status(403).json({ message: `Requires ${requiredRole} role` });
  }
  next();
};