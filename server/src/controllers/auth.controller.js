const crypto = require ('crypto');
const jwt = require ('jsonwebtoken');
const User = require ('../models/User');
const jwtUtils = require ('../utils/jwt');
const accountLock = require ('../middleware/accountLock');
const logAction = require ('../utils/logAction');
const emailService = require ('../services/email.service');

// Cookie options
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
};

exports.register = async (req, res) => {
  try {
    let {email, password, displayName} = req.body;

    if (!email || !password || !displayName) {
      return res.status (400).json ({
        success: false,
        message: 'All fields are required.',
      });
    }

    email = email.trim ().toLowerCase ();

    const existingUser = await User.findOne ({email});

    if (existingUser) {
      // log the action (failure)
      await logAction (
        null,
        'REGISTER_FAILED',
        req,
        {email, reason: 'Email already registered'},
        false
      );
      return res.status (409).json ({
        success: false,
        message: 'Email already registered.',
      });
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date(Date.now() + 6 * 60 * 60 * 1000); // 6 hours

    const user = await User.create ({
      email,
      password,
      displayName,
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: verificationExpires,
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const verificationUrl = `${clientUrl}/verify-email/${verificationToken}`;

    await emailService.sendVerificationEmail({
      to: user.email,
      displayName: user.displayName,
      verificationUrl,
    });

    // ✅ Log success
    await logAction (
      user._id,
      'REGISTER_SUCCESS',
      req,
      {email: user.email},
      true
    );

    return res.status (201).json ({
      success: true,
      requiresEmailVerification: true,
      message: 'Registration successful! A verification link has been sent to your email address.',
      devVerificationUrl: process.env.NODE_ENV !== 'production' ? verificationUrl : undefined,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        isEmailVerified: false,
      },
    });
  } catch (error) {
    console.error ('========== REGISTER ERROR ==========');
    console.error (error);
    console.error (error.stack);

    // log the action (failure)
    await logAction (null, 'REGISTER', req, {}, false);

    return res.status (500).json ({
      success: false,
      message: error.message,
    });
  }
};

exports.login = async (req, res) => {
  try {
    let {email, password} = req.body;

    if (!email || !password) {
      return res.status (400).json ({
        success: false,
        message: 'Email and password are required.',
      });
    }

    email = email.trim ().toLowerCase ();

    const user = await User.findOne ({email}).select ('+password');

    const lockStatus = await accountLock.isAccountLocked (email, user);
    if (lockStatus.locked) {
      return res.status (429).json ({
        success: false,
        message: `Account temporarily locked due to too many failed attempts. Try again in ${lockStatus.remainingSeconds} seconds.`,
      });
    }

    if (!user) {
      await accountLock.incrementFailedAttempts (email);
      return res.status (401).json ({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword (password);
    if (!isMatch) {
      const result = await accountLock.incrementFailedAttempts (email, user);
      if (result.locked) {
        logAction (user._id, 'ACCOUNT_LOCKED', req, { email, attempts: result.attempts }, false).catch(() => {});
        emailService.sendLockoutAlert({
          to: user.email,
          displayName: user.displayName,
          remainingMinutes: 15,
          ipAddress: req.ip || req.connection?.remoteAddress || 'Unknown',
        }).catch((err) => console.error('[Lockout Alert Error]:', err.message));

        return res.status (429).json ({
          success: false,
          message: `Account temporarily locked after ${result.attempts} failed attempts. Please try again in 15 minutes.`,
        });
      }

      logAction (user._id, 'LOGIN_FAILED', req, { email, remainingAttempts: result.remainingAttempts }, false).catch(() => {});
      return res.status (401).json ({
        success: false,
        message: `Invalid email or password. ${result.remainingAttempts} attempt(s) remaining before account lockout.`,
      });
    }

    // Reset attempts on successful password match
    await accountLock.resetLoginAttempts (email, user);

    // If email is not verified, block sign-in with 403
    if (user.isEmailVerified === false) {
      logAction(user._id, 'LOGIN_BLOCKED_UNVERIFIED', req, { email: user.email }, false).catch(() => {});
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email address before signing in. Check your inbox or request a new verification link.',
        email: user.email,
      });
    }

    // If 2FA is enabled, return 2FA challenge with a signed 5-minute tempToken
    if (user.twoFactorEnabled) {
      const tempToken = jwt.sign(
        { userId: user._id, type: '2fa_pending' },
        process.env.JWT_ACCESS_SECRET || process.env.JWT_SECRET || 'pulse-jwt-secret-key',
        { expiresIn: '5m' }
      );

      logAction(user._id, 'LOGIN_2FA_CHALLENGE', req, {}, true).catch(() => {});

      return res.status (200).json ({
        success: true,
        requires2FA: true,
        tempToken,
        message: 'Two-factor authentication required.',
      });
    }

    const accessToken = jwtUtils.createAccessToken (user._id);
    const refreshToken = jwtUtils.createRefreshToken (user._id);

    res.cookie ('refreshToken', refreshToken, cookieOptions);

    logAction(user._id, 'LOGIN', req, {}, true).catch((err) =>
      console.error('[AuditLog Error]:', err.message)
    );

    return res.status (200).json ({
      success: true,
      message: 'Login successful.',
      accessToken,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        twoFactorEnabled: user.twoFactorEnabled || false,
      },
    });
  } catch (error) {
    console.error ('Login Error:', error);

    return res.status (500).json ({
      success: false,
      message: 'Internal Server Error.',
    });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    return res.status (200).json ({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        avatar: user.avatar || null,
      },
    });
  } catch (error) {
    console.error ('Get me error:', error);
    return res.status (500).json ({
      success: false,
      message: 'Failed to load current user.',
    });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status (401).json ({
        success: false,
        message: 'Refresh token not found.',
      });
    }

    const decoded = jwtUtils.verifyRefreshToken (refreshToken);

    const user = await User.findById (decoded.id);

    if (!user) {
      return res.status (401).json ({
        success: false,
        message: 'User not found.',
      });
    }

    // Check if the refresh token is stored (hashed) and not expired
    const hashedToken = crypto
      .createHash ('sha256')
      .update (refreshToken)
      .digest ('hex');

    const storedToken = user.refreshTokens.find (
      t => t.token === hashedToken && t.expiresAt > new Date ()
    );

    if (!storedToken) {
      // Token not found or expired; clear all tokens for this user? (optional)
      return res
        .status (401)
        .json ({success: false, message: 'Invalid or expired refresh token.'});
    }

    // Rotate: remove the used token
    user.refreshTokens = user.refreshTokens.filter (
      t => t.token !== hashedToken
    );

    // Generate a new refresh token
    const newRefreshToken = jwtUtils.createRefreshToken (user._id);
    const newHashed = crypto
      .createHash ('sha256')
      .update (newRefreshToken)
      .digest ('hex');

    // Store the new token with expiry (e.g., 7 days from now)
    const expiresAt = new Date (Date.now () + 7 * 24 * 60 * 60 * 1000);

    user.refreshTokens.push ({token: newHashed, expiresAt});
    // Limit the number of tokens (optional)

    if (user.refreshTokens.length > 5) {
      // Remove the oldest
      user.refreshTokens.sort ((a, b) => a.createdAt - b.createdAt);

      user.refreshTokens = user.refreshTokens.slice (-5);
    }

    await user.save ();

    const newAccessToken = jwtUtils.createAccessToken (user._id);

    // Set the new refresh token in a cookie (httpOnly)
    res.cookie ('refreshToken', newRefreshToken, cookieOptions);

    return res.status (200).json ({
      success: true,
      accessToken: newAccessToken,
    });
  } catch (error) {
    console.error ('Refresh Token Error:', error);

    res.clearCookie ('refreshToken', {path: '/'});

    return res.status (401).json ({
      success: false,
      message: 'Invalid or expired refresh token.',
    });
  }
};

exports.logout = async (req, res) => {
  try {
    const userId = req.user.id; // assuming user is authenticated
    // Remove all refresh tokens from DB
    await User.findByIdAndUpdate (userId, {refreshTokens: []});
    res.clearCookie ('refreshToken', {
      path: '/',
      httpOnly: true,
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
      secure: process.env.NODE_ENV === 'production',
    });
    return res
      .status (200)
      .json ({success: true, message: 'Logged out successfully.'});
  } catch (error) {
    console.error ('Logout Error:', error);
    res.clearCookie ('refreshToken', {
      path: '/',
      httpOnly: true,
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'strict',
      secure: process.env.NODE_ENV === 'production',
    });
    // log the action (failure)
    await logAction (req.user.id, 'LOGOUT', req, {}, false);
    return res.status (200).json ({
      success: true,
      message: 'Logged out successfully.',
    });
  }
};
