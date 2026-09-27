const crypto = require('crypto');
const User = require('../models/User');
const emailService = require('../services/email.service');
const logAction = require('../utils/logAction');
const { redis } = require('../utils/redis');

const MAX_RESEND_PER_HOUR = 3;
const RESEND_WINDOW_SECONDS = 3600; // 1 hour

/**
 * Confirms email verification token from email link.
 * GET /api/auth/verify-email/:token
 */
exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    if (!token || typeof token !== 'string') {
      return res.status(400).json({
        success: false,
        code: 'TOKEN_INVALID',
        message: 'A verification token is required.',
      });
    }

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: new Date() },
    }).select('+emailVerificationToken +emailVerificationExpires');

    if (!user) {
      return res.status(400).json({
        success: false,
        code: 'TOKEN_INVALID_OR_EXPIRED',
        message: 'Verification link is invalid or has expired. Please request a new verification email.',
      });
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = null;
    user.emailVerificationExpires = null;
    await user.save();

    logAction(user._id, 'EMAIL_VERIFIED', req, { email: user.email }, true).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'Email address verified successfully. You can now log in.',
    });
  } catch (error) {
    console.error('Verify Email Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

/**
 * Resends a verification email (rate-limited to 3 times per hour).
 * POST /api/auth/resend-verification
 */
exports.resendVerification = async (req, res) => {
  try {
    let { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required.',
      });
    }

    email = String(email).trim().toLowerCase();

    // Check rate limit in Redis (max 3x per hour)
    try {
      const rateLimitKey = `email:resend:${email}`;
      const count = await redis.incr(rateLimitKey);
      if (count === 1) {
        await redis.expire(rateLimitKey, RESEND_WINDOW_SECONDS);
      }
      if (count > MAX_RESEND_PER_HOUR) {
        const ttl = await redis.ttl(rateLimitKey);
        return res.status(429).json({
          success: false,
          code: 'RATE_LIMIT_EXCEEDED',
          message: `Too many verification requests. Please try again in ${Math.ceil(ttl / 60)} minutes.`,
        });
      }
    } catch (redisErr) {
      console.warn('Redis rate limit check error:', redisErr.message);
    }

    const user = await User.findOne({ email }).select('+emailVerificationToken +emailVerificationExpires');

    // Anti-enumeration: Return generic success even if user not found
    if (!user) {
      return res.status(200).json({
        success: true,
        message: 'If an unverified account exists with that email, a verification link has been sent.',
      });
    }

    if (user.isEmailVerified) {
      return res.status(200).json({
        success: true,
        message: 'This email address is already verified. You can log in.',
      });
    }

    // Generate new token & 6-hour expiry
    const verificationToken = crypto.randomBytes(32).toString('hex');
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = new Date(Date.now() + 6 * 60 * 60 * 1000);
    await user.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verificationUrl = `${clientUrl}/verify-email/${verificationToken}`;

    // Non-blocking email dispatch — avoids HTTP timeout if SMTP handshake takes several seconds
    emailService
      .sendVerificationEmail({
        to: user.email,
        displayName: user.displayName,
        verificationUrl,
      })
      .then((res) => {
        if (res?.success) {
          console.log(`✅ [ResendVerification] Verification email sent to ${user.email} (ID: ${res.messageId})`);
        } else {
          console.warn(`⚠️ [ResendVerification] Delivery warning for ${user.email}:`, res?.error);
        }
      })
      .catch((err) => {
        console.error('[ResendVerification] Email delivery error (non-fatal):', err.message);
      });

    logAction(user._id, 'EMAIL_VERIFICATION_RESENT', req, { email: user.email }, true).catch(() => {});

    return res.status(200).json({
      success: true,
      message: 'A new verification email has been sent. Please check your inbox.',
      devVerificationUrl: process.env.NODE_ENV !== 'production' ? verificationUrl : undefined,
    });
  } catch (error) {
    console.error('Resend Verification Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};
