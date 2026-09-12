const logAction = require('../utils/logAction');

const getExplicitAction = (method, originalUrl) => {
  if (originalUrl.includes('/auth/login')) return 'LOGIN';
  if (originalUrl.includes('/auth/register')) return 'REGISTER';
  if (originalUrl.includes('/auth/logout')) return 'LOGOUT';
  if (originalUrl.includes('/auth/2fa/verify')) return '2FA_VERIFIED';
  if (originalUrl.includes('/auth/2fa/disable')) return '2FA_DISABLED';
  if (originalUrl.includes('/auth/2fa/setup')) return '2FA_SETUP';

  if (originalUrl.includes('/workspaces')) {
    if (method === 'POST' && originalUrl.endsWith('/invites')) return 'MEMBER_INVITED';
    if (method === 'POST' && originalUrl.endsWith('/invites/accept')) return 'INVITE_ACCEPTED';
    if (method === 'POST') return 'WORKSPACE_CREATED';
    if (method === 'PUT' && originalUrl.includes('/members/')) return 'MEMBER_ROLE_UPDATED';
    if (method === 'DELETE' && originalUrl.includes('/members/')) return 'MEMBER_REMOVED';
    if (method === 'PUT') return 'WORKSPACE_UPDATED';
    if (method === 'DELETE') return 'WORKSPACE_DELETED';
  }

  if (originalUrl.includes('/rooms')) {
    if (method === 'POST') return 'ROOM_CREATED';
    if (method === 'PUT') return 'ROOM_UPDATED';
    if (method === 'DELETE') return 'ROOM_DELETED';
  }

  if (originalUrl.includes('/messages')) {
    if (method === 'PUT' && originalUrl.includes('/pin')) return 'MESSAGE_PINNED';
    if (method === 'PUT' && originalUrl.includes('/edit')) return 'MESSAGE_EDITED';
    if (method === 'DELETE') return 'MESSAGE_DELETED';
    if (method === 'POST') return 'MESSAGE_SENT';
  }

  if (originalUrl.includes('/files')) {
    if (method === 'POST') return 'FILE_UPLOADED';
    if (method === 'DELETE') return 'FILE_DELETED';
  }

  if (originalUrl.includes('/compliance')) {
    if (originalUrl.includes('delete-account')) return 'ACCOUNT_DELETED';
    if (originalUrl.includes('export-data')) return 'DATA_EXPORTED';
  }

  if (method === 'POST') return 'CREATE';
  if (method === 'PUT' || method === 'PATCH') return 'UPDATE';
  if (method === 'DELETE') return 'DELETE';
  return 'READ';
};

const auditMiddleware = async (req, res, next) => {
  const start = Date.now();
  let responseBody = null;
  const originalJson = res.json;

  res.json = function (body) {
    responseBody = body;
    return originalJson.call(this, body);
  };

  next();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const { method, originalUrl, ip, user } = req;
    const status = res.statusCode;

    // Skip static assets
    if (originalUrl.startsWith('/uploads')) return;

    const action = req.auditAction || getExplicitAction(method, originalUrl);

    // Only log if we have a user (authenticated) or if it's an auth attempt
    if (user || originalUrl.includes('/auth')) {
      logAction(
        user?._id || 'anonymous',
        action,
        req,
        {
          method,
          url: originalUrl,
          status,
          duration: `${duration}ms`,
          ip,
          userAgent: req.headers['user-agent'],
          workspaceId: req.workspace?._id,
          responseBody: process.env.NODE_ENV === 'development' ? responseBody : undefined,
        },
        status < 400
      ).catch(() => {});
    }
  });
};

/**
 * Route-level tag to explicitly name an audit event
 */
const auditTag = (actionName) => (req, res, next) => {
  req.auditAction = actionName;
  next();
};

module.exports = auditMiddleware;
module.exports.auditMiddleware = auditMiddleware;
module.exports.auditTag = auditTag;