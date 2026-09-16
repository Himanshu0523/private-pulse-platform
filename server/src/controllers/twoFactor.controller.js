const jwt = require('jsonwebtoken');
const User = require('../models/User');
const twoFactorService = require('../services/2fa.service');
const emailService = require('../services/email.service');
const jwtUtils = require('../utils/jwt');
const logAction = require('../utils/logAction');
const accountLock = require('../middleware/accountLock');
const tokenFamilyService = require('../services/tokenFamily.service');
const anomalyService = require('../services/anomalyDetection.service');

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days family TTL (matching auth.controller.js)
  path: '/',
};

/**
 * Initiates 2FA setup: generates secret, QR code, and stores temporary secret.
 * POST /api/auth/2fa/setup (Protected)
 */
exports.setup2FA = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (user.twoFactorEnabled) {
      return res.status(400).json({
        success: false,
        message: 'Two-factor authentication is already enabled for this account.',
      });
    }

    const secret = twoFactorService.generateSecret({
      email: user.email,
      serviceName: 'Pulse',
    });

    const qrCodeDataUrl = await twoFactorService.generateQRCodeDataURL(secret.otpauth_url);

    user.twoFactorTempSecret = secret.base32;
    await user.save();

    await logAction(user._id, '2FA_SETUP_INITIATED', req, {}, true);

    return res.status(200).json({
      success: true,
      secret: secret.base32,
      qrCode: qrCodeDataUrl,
      otpauthUrl: secret.otpauth_url,
    });
  } catch (error) {
    console.error('2FA Setup Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

/**
 * Confirms 2FA setup with initial TOTP verification token and generates backup codes.
 * POST /api/auth/2fa/verify-setup (Protected)
 */
exports.verifySetup2FA = async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, message: 'Verification code is required.' });
    }

    const user = await User.findById(req.user._id).select('+twoFactorTempSecret');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (!user.twoFactorTempSecret) {
      return res.status(400).json({
        success: false,
        message: '2FA setup was not initiated. Please start setup first.',
      });
    }

    const isValid = twoFactorService.verifyToken({
      secret: user.twoFactorTempSecret,
      token,
      window: 1,
    });

    if (!isValid) {
      await logAction(user._id, '2FA_SETUP_FAILED', req, { reason: 'Invalid token' }, false);
      return res.status(400).json({
        success: false,
        message: 'Invalid verification code. Please check your authenticator app and try again.',
      });
    }

    // Generate 10 single-use recovery backup codes
    const backupCodes = twoFactorService.generateBackupCodes(10);
    const hashedBackupCodes = backupCodes.map((code) => twoFactorService.hashBackupCode(code));

    user.twoFactorEnabled = true;
    user.twoFactorSecret = user.twoFactorTempSecret;
    user.twoFactorTempSecret = null;
    user.twoFactorBackupCodes = hashedBackupCodes;
    await user.save();

    await logAction(user._id, '2FA_ENABLED', req, {}, true);

    // Send security notification email (non-blocking)
    emailService
      .sendSecurityAlert({
        to: user.email,
        displayName: user.displayName,
        title: 'Two-Factor Authentication Enabled',
        message: 'Two-Factor Authentication (2FA) is now active on your Pulse account. You will need your authenticator app each time you sign in.',
      })
      .catch((err) => console.error('Error dispatching 2FA email alert:', err.message));

    return res.status(200).json({
      success: true,
      message: 'Two-factor authentication enabled successfully.',
      backupCodes,
    });
  } catch (error) {
    console.error('Verify 2FA Setup Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

/**
 * Validates 2FA during login using the temporary session token.
 * POST /api/auth/2fa/verify-login (Public)
 */
exports.verify2FALogin = async (req, res) => {
  try {
    const { tempToken, isBackupCode } = req.body;
    // Bug 7 fix: Normalize code from both 'code' and 'token' fields (matches Joi .or('code', 'token'))
    const code = req.body.code || req.body.token;

    if (!tempToken || !code) {
      return res.status(400).json({
        success: false,
        message: 'Temporary token and verification code are required.',
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'pulse-jwt-secret-key');
    } catch (jwtErr) {
      return res.status(401).json({
        success: false,
        message: '2FA authentication session expired. Please log in again.',
      });
    }

    if (decoded.type !== '2fa_pending') {
      return res.status(401).json({ success: false, message: 'Invalid token type.' });
    }

    const user = await User.findById(decoded.userId).select('+twoFactorSecret +twoFactorBackupCodes');
    if (!user || !user.twoFactorEnabled) {
      return res.status(404).json({ success: false, message: 'User not found or 2FA not enabled.' });
    }

    let isValid = false;
    let usedBackupCode = false;

    if (isBackupCode) {
      const backupResult = twoFactorService.verifyBackupCode(code, user.twoFactorBackupCodes);
      if (backupResult.valid) {
        isValid = true;
        usedBackupCode = true;
        user.twoFactorBackupCodes = backupResult.remainingCodes;
        await user.save();
      }
    } else {
      isValid = twoFactorService.verifyToken({
        secret: user.twoFactorSecret,
        token: code,
        window: 1,
      });
    }

    if (!isValid) {
      await logAction(user._id, '2FA_LOGIN_FAILED', req, { isBackupCode }, false);
      return res.status(401).json({
        success: false,
        message: isBackupCode
          ? 'Invalid or already consumed backup code.'
          : 'Invalid 2FA code. Please verify the code on your authenticator app.',
      });
    }

    // Success: Issue active tokens using Token Family system (Bug 2 fix)
    const accessToken = jwtUtils.createAccessToken(user._id);
    const fingerprint = anomalyService.computeFingerprint(req);
    const { familyId, tokenId } = await tokenFamilyService.createTokenFamily(user._id, fingerprint);
    res.cookie('refreshToken', `${familyId}:${tokenId}`, cookieOptions);

    await accountLock.resetLoginAttempts(user.email, user);
    await logAction(user._id, '2FA_LOGIN_SUCCESS', req, { usedBackupCode }, true);

    return res.status(200).json({
      success: true,
      message: '2FA verification successful.',
      accessToken,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        twoFactorEnabled: true,
      },
    });
  } catch (error) {
    console.error('Verify 2FA Login Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

/**
 * Regenerates 10 new backup recovery codes (invalidating previous codes).
 * POST /api/auth/2fa/backup (Protected)
 */
exports.regenerateBackupCodes = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, message: 'Password is required to regenerate backup codes.' });
    }

    const user = await User.findById(req.user._id).select('+password +twoFactorBackupCodes');
    if (!user || !user.twoFactorEnabled) {
      return res.status(400).json({ success: false, message: '2FA is not enabled on this account.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect password.' });
    }

    const backupCodes = twoFactorService.generateBackupCodes(10);
    const hashedBackupCodes = backupCodes.map((c) => twoFactorService.hashBackupCode(c));

    user.twoFactorBackupCodes = hashedBackupCodes;
    await user.save();

    await logAction(user._id, '2FA_BACKUP_CODES_REGENERATED', req, {}, true);

    return res.status(200).json({
      success: true,
      message: 'New backup codes generated. Old codes are now invalid.',
      backupCodes,
    });
  } catch (error) {
    console.error('Regenerate Backup Codes Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

/**
 * Disables 2FA on the account after password confirmation.
 * POST /api/auth/2fa/disable (Protected)
 */
exports.disable2FA = async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, message: 'Password is required to disable 2FA.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (!user.twoFactorEnabled) {
      return res.status(400).json({ success: false, message: '2FA is not currently enabled.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Incorrect password.' });
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = null;
    user.twoFactorTempSecret = null;
    user.twoFactorBackupCodes = [];
    await user.save();

    await logAction(user._id, '2FA_DISABLED', req, {}, true);

    emailService
      .sendSecurityAlert({
        to: user.email,
        displayName: user.displayName,
        title: 'Two-Factor Authentication Disabled',
        message: 'Two-factor authentication has been disabled on your account. If you did not make this change, please change your password immediately.',
      })
      .catch((err) => console.error('Error dispatching 2FA disabled email:', err.message));

    return res.status(200).json({
      success: true,
      message: 'Two-factor authentication has been disabled.',
    });
  } catch (error) {
    console.error('Disable 2FA Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};
