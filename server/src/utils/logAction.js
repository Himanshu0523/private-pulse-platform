const AuditLog = require('../models/AuditLog');

const logAction = async (userId, action, req, details = {}, success = true) => {
  try {
    const ip = req.ip || req.connection.remoteAddress;
    const userAgent = req.headers['user-agent'] || 'unknown';
    AuditLog.create({
      user: userId,
      action,
      ip,
      userAgent,
      details,
      success,
    }).catch(err => console.error('Audit log error:', err));
  } catch (err) {
    console.error('Audit log error:', err);
  }
};

module.exports = logAction;