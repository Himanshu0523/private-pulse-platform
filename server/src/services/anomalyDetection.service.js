/**
 * Session Anomaly Detection & Device Fingerprinting Service
 * Detects unrecognized device logins and enforces step-up authentication on sensitive operations.
 */
const crypto = require('crypto');
const emailService = require('./email.service');

/**
 * Compute lightweight device fingerprint hash from request headers.
 */
function computeFingerprint(req) {
  const userAgent = req.headers['user-agent'] || 'Unknown-Browser';
  const acceptLang = req.headers['accept-language'] || '';
  const clientIp = req.ip || req.connection?.remoteAddress || '127.0.0.1';

  const rawString = `${userAgent}|${acceptLang}|${clientIp.split('.').slice(0, 3).join('.')}`;
  return crypto.createHash('sha256').update(rawString).digest('hex');
}

/**
 * Check if the request comes from a known device fingerprint for the user.
 * If unrecognized, registers device and triggers new device security alert email.
 */
async function inspectLoginDevice(user, req) {
  const fingerprintHash = computeFingerprint(req);
  const userAgent = req.headers['user-agent'] || 'Unknown Browser';
  const clientIp = req.ip || req.connection?.remoteAddress || 'Unknown IP';

  user.knownDevices = user.knownDevices || [];

  const existingDevice = user.knownDevices.find(
    (d) => d.fingerprintHash === fingerprintHash
  );

  if (existingDevice) {
    existingDevice.lastSeen = new Date();
    await user.save();
    return { isRecognized: true, device: existingDevice };
  }

  // New unrecognized device detected!
  const newDevice = {
    fingerprintHash,
    userAgent,
    ip: clientIp,
    firstSeen: new Date(),
    lastSeen: new Date()
  };

  user.knownDevices.push(newDevice);
  await user.save();

  // Trigger non-blocking security email notification for new device login
  if (user.email && emailService.sendSecurityAlertEmail) {
    emailService.sendSecurityAlertEmail(user.email, {
      type: 'NEW_DEVICE_LOGIN',
      device: userAgent,
      ip: clientIp,
      time: new Date().toUTCString()
    }).catch((err) => console.error('[AnomalyDetection] Email alert failed:', err.message));
  }

  return { isRecognized: false, device: newDevice };
}

/**
 * Check if a sensitive action (e.g. data export, account deletion, 2FA modification)
 * requires Step-Up Re-Authentication because the session is on an unrecognized device.
 */
function requiresStepUpAuth(user, req) {
  const fingerprintHash = computeFingerprint(req);
  const known = user.knownDevices?.some((d) => d.fingerprintHash === fingerprintHash);
  return !known; // Step-up required if device is not in knownDevices list
}

module.exports = {
  computeFingerprint,
  inspectLoginDevice,
  requiresStepUpAuth
};
