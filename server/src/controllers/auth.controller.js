const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const jwtUtils = require("../utils/jwt");
const accountLock = require("../middleware/accountLock");
const logAction = require("../utils/logAction");
const emailService = require("../services/email.service");

const { isPasswordBreached } = require("../services/breachCheck.service");
const tokenFamilyService = require("../services/tokenFamily.service");
const webauthnService = require("../services/webauthn.service");
const anomalyService = require("../services/anomalyDetection.service");

// Cookie options
// Cookie options
// In production (Vercel frontend -> Render backend), sameSite must be 'none' with secure: true for cross-site cookie delivery.
// In dev (localhost:5173 -> localhost:5000), sameSite is 'lax' to avoid third-party cookie restrictions over plain HTTP.
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days family TTL
  path: "/",
};

exports.register = async (req, res) => {
  try {
    console.log("[Register] Incoming body keys:", Object.keys(req.body || {}));
    console.log(
      "[Register] email:",
      req.body?.email,
      "| displayName:",
      req.body?.displayName,
      "| password length:",
      req.body?.password?.length,
    );

    let { email, password, displayName } = req.body;

    if (!email || !password || !displayName) {
      console.warn(
        "[Register] Missing fields — email:",
        !!email,
        "password:",
        !!password,
        "displayName:",
        !!displayName,
      );
      return res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
    }

    // Hash-DoS defense: limit password length before executing expensive hashing
    const MAX_PASSWORD_LENGTH = 128;
    if (password.length > MAX_PASSWORD_LENGTH) {
      return res.status(400).json({
        success: false,
        message: `Password must not exceed ${MAX_PASSWORD_LENGTH} characters.`,
      });
    }

    email = email.trim().toLowerCase();

    // HaveIBeenPwned breach check
    const isBreached = await isPasswordBreached(password);
    if (isBreached) {
      return res.status(400).json({
        success: false,
        message:
          "This password has appeared in public security breaches. For your security, please choose a stronger password.",
      });
    }

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      // log the action (failure)
      await logAction(
        null,
        "REGISTER_FAILED",
        req,
        { email, reason: "Email already registered" },
        false,
      );
      return res.status(409).json({
        success: false,
        message: "Email already registered.",
      });
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpires = new Date(Date.now() + 6 * 60 * 60 * 1000); // 6 hours

    const user = await User.create({
      email,
      password,
      displayName,
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: verificationExpires,
    });

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const verificationUrl = `${clientUrl}/verify-email/${verificationToken}`;

    // Non-blocking: email failure should NOT prevent successful registration
    emailService
      .sendVerificationEmail({
        to: user.email,
        displayName: user.displayName,
        verificationUrl,
      })
      .then((emailRes) => {
        if (emailRes?.success) {
          console.log(
            `✅ [Register] Verification email sent to ${user.email} (ID: ${emailRes.messageId})`,
          );
        } else {
          console.warn(
            `⚠️ [Register] Verification email delivery warning for ${user.email}:`,
            emailRes?.error,
          );
        }
      })
      .catch((emailErr) => {
        console.error(
          "[Register] Verification email failed (non-fatal):",
          emailErr.message,
        );
      });

    // ✅ Log success
    await logAction(
      user._id,
      "REGISTER_SUCCESS",
      req,
      { email: user.email },
      true,
    );

    const requireVerification =
      process.env.REQUIRE_EMAIL_VERIFICATION !== "false";

    // If verification is mandatory, do NOT issue access/refresh tokens.
    // The user must verify their email before they can sign in.
    if (requireVerification) {
      return res.status(201).json({
        success: true,
        requiresEmailVerification: true,
        message:
          "Account created successfully! Please check your email to verify your account before logging in.",
        devVerificationUrl:
          process.env.NODE_ENV !== "production" ? verificationUrl : undefined,
        user: {
          id: user._id,
          email: user.email,
          displayName: user.displayName,
          isEmailVerified: false,
          twoFactorEnabled: false,
        },
      });
    }

    // When REQUIRE_EMAIL_VERIFICATION is explicitly 'false', issue tokens immediately
    const accessToken = jwtUtils.createAccessToken(user._id);

    try {
      const fingerprint = anomalyService.computeFingerprint(req);
      const { familyId, tokenId } = await tokenFamilyService.createTokenFamily(
        user._id,
        fingerprint,
      );
      const refreshTokenCookie = `${familyId}:${tokenId}`;
      res.cookie("refreshToken", refreshTokenCookie, cookieOptions);
    } catch (tokenErr) {
      console.warn("[Register] Token family create notice:", tokenErr.message);
    }

    return res.status(201).json({
      success: true,
      requiresEmailVerification: false,
      message: "Account created successfully!",
      accessToken,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        isEmailVerified: false,
        twoFactorEnabled: false,
      },
    });
  } catch (error) {
    // Race-condition defense: if two concurrent requests bypass findOne simultaneously,
    // MongoDB's unique index on `email` throws E11000. Catch and return 409 cleanly.
    if (error.code === 11000 || error.name === 'MongoServerError' && error.message.includes('E11000')) {
      await logAction(null, "REGISTER_FAILED", req, { email: req.body?.email, reason: "Duplicate key race (E11000)" }, false);
      return res.status(409).json({
        success: false,
        message: "Email already registered.",
      });
    }

    console.error("========== REGISTER ERROR ==========");
    console.error(error);
    console.error(error.stack);

    // log the action (failure)
    await logAction(null, "REGISTER", req, {}, false);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.login = async (req, res) => {
  try {
    let { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    email = email.trim().toLowerCase();

    const user = await User.findOne({ email }).select("+password");

    const lockStatus = await accountLock.isAccountLocked(email, user);
    if (lockStatus.locked) {
      return res.status(429).json({
        success: false,
        message: `Account temporarily locked due to too many failed attempts. Try again in ${lockStatus.remainingSeconds} seconds.`,
      });
    }

    if (!user) {
      await accountLock.incrementFailedAttempts(email);
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      const result = await accountLock.incrementFailedAttempts(email, user);
      if (result.locked) {
        logAction(
          user._id,
          "ACCOUNT_LOCKED",
          req,
          { email, attempts: result.attempts },
          false,
        ).catch(() => {});
        emailService
          .sendLockoutAlert({
            to: user.email,
            displayName: user.displayName,
            remainingMinutes: 15,
            ipAddress: req.ip || req.connection?.remoteAddress || "Unknown",
          })
          .catch((err) => console.error("[Lockout Alert Error]:", err.message));

        return res.status(429).json({
          success: false,
          message: `Account temporarily locked after ${result.attempts} failed attempts. Please try again in 15 minutes.`,
        });
      }

      logAction(
        user._id,
        "LOGIN_FAILED",
        req,
        { email, remainingAttempts: result.remainingAttempts },
        false,
      ).catch(() => {});
      return res.status(401).json({
        success: false,
        message: `Invalid email or password. ${result.remainingAttempts} attempt(s) remaining before account lockout.`,
      });
    }

    // Reset attempts on successful password match
    await accountLock.resetLoginAttempts(email, user);

    // If email is not verified, block login unless REQUIRE_EMAIL_VERIFICATION is explicitly set to 'false'
    if (user.isEmailVerified === false) {
      if (process.env.REQUIRE_EMAIL_VERIFICATION !== "false") {
        logAction(
          user._id,
          "LOGIN_BLOCKED_UNVERIFIED",
          req,
          { email: user.email },
          false,
        ).catch(() => {});
        return res.status(403).json({
          success: false,
          code: "EMAIL_NOT_VERIFIED",
          message:
            "Please verify your email address before signing in. Check your inbox or request a new verification link.",
          email: user.email,
        });
      } else {
        // Automatically verify user on successful login
        user.isEmailVerified = true;
        user.emailVerificationToken = null;
        user.emailVerificationExpires = null;
        await user.save().catch(() => {});
      }
    }

    // If 2FA is enabled, return 2FA challenge with a signed 5-minute tempToken
    if (user.twoFactorEnabled) {
      const tempToken = jwt.sign(
        { userId: user._id, type: "2fa_pending" },
        process.env.JWT_ACCESS_SECRET ||
          process.env.JWT_SECRET ||
          "pulse-jwt-secret-key",
        { expiresIn: "5m" },
      );

      logAction(user._id, "LOGIN_2FA_CHALLENGE", req, {}, true).catch(() => {});

      return res.status(200).json({
        success: true,
        requires2FA: true,
        tempToken,
        message: "Two-factor authentication required.",
      });
    }

    // Inspect login device & fingerprint anomaly detection
    await anomalyService.inspectLoginDevice(user, req);

    const accessToken = jwtUtils.createAccessToken(user._id);

    // Create token family lineage in Redis for rotation + reuse detection
    const fingerprint = anomalyService.computeFingerprint(req);
    const { familyId, tokenId } = await tokenFamilyService.createTokenFamily(
      user._id,
      fingerprint,
    );
    const refreshTokenCookie = `${familyId}:${tokenId}`;

    res.cookie("refreshToken", refreshTokenCookie, cookieOptions);

    logAction(user._id, "LOGIN", req, {}, true).catch((err) =>
      console.error("[AuditLog Error]:", err.message),
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      accessToken,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        twoFactorEnabled: user.twoFactorEnabled || false,
      },
    });
  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal Server Error.",
    });
  }
};

exports.getMe = async (req, res) => {
  try {
    const user = req.user;

    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Not authenticated" });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        displayName: user.displayName,
        avatar: user.avatar || null,
        twoFactorEnabled: !!user.twoFactorEnabled,
        isEmailVerified: !!user.isEmailVerified,
      },
    });
  } catch (error) {
    console.error("Get me error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load current user.",
    });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const refreshTokenCookie = req.cookies.refreshToken;

    if (!refreshTokenCookie) {
      return res.status(401).json({
        success: false,
        message: "Refresh token cookie not found.",
      });
    }

    const parts = refreshTokenCookie.split(":");
    let result;

    if (parts.length === 2) {
      const [familyId, tokenId] = parts;
      const fingerprint = anomalyService.computeFingerprint(req);
      result = await tokenFamilyService.verifyAndRotateToken(
        familyId,
        tokenId,
        fingerprint,
      );
    } else {
      // Fallback legacy JWT verification
      try {
        const decoded = jwtUtils.verifyRefreshToken(refreshTokenCookie);
        result = {
          status: "valid",
          userId: decoded.id,
          newTokenId: tokenFamilyService.generateTokenId(),
        };
      } catch (err) {
        result = { status: "expired" };
      }
    }

    if (result.status === "reuse_detected") {
      res.clearCookie("refreshToken", { path: "/" });
      return res.status(401).json({
        success: false,
        code: "SESSION_REVOKED_REUSE_DETECTED",
        message: result.message,
      });
    }

    if (result.status !== "valid" || !result.userId) {
      res.clearCookie("refreshToken", { path: "/" });
      return res.status(401).json({
        success: false,
        message: "Invalid or expired session. Please log in again.",
      });
    }

    const newAccessToken = jwtUtils.createAccessToken(result.userId);
    const newCookie =
      parts.length === 2
        ? `${parts[0]}:${result.newTokenId}`
        : refreshTokenCookie;

    res.cookie("refreshToken", newCookie, cookieOptions);

    return res.status(200).json({
      success: true,
      accessToken: newAccessToken,
    });
  } catch (error) {
    console.error("Refresh Token Error:", error);
    res.clearCookie("refreshToken", { path: "/" });
    return res.status(401).json({
      success: false,
      message: "Invalid or expired refresh token.",
    });
  }
};

exports.logout = async (req, res) => {
  try {
    const refreshTokenCookie = req.cookies ? req.cookies.refreshToken : null;
    if (refreshTokenCookie) {
      const parts = refreshTokenCookie.split(":");
      if (parts.length === 2) {
        const familyId = parts[0];
        await tokenFamilyService.revokeFamily(
          familyId,
          req.user ? req.user._id : null,
        );
      }
    }
    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, { refreshTokens: [] });
    }
    res.clearCookie("refreshToken", cookieOptions);
    return res
      .status(200)
      .json({ success: true, message: "Logged out successfully." });
  } catch (error) {
    console.error("Logout Error:", error);
    res.clearCookie("refreshToken", cookieOptions);
    return res
      .status(200)
      .json({ success: true, message: "Logged out successfully." });
  }
};

exports.signOutEverywhere = async (req, res) => {
  try {
    const userId = req.user._id;
    const count = await tokenFamilyService.signOutEverywhere(userId);
    await User.findByIdAndUpdate(userId, { refreshTokens: [] });
    res.clearCookie("refreshToken", cookieOptions);

    logAction(userId, "SIGN_OUT_EVERYWHERE", req, { count }, true).catch(
      () => {},
    );

    return res.status(200).json({
      success: true,
      message: `Successfully signed out of ${count || "all"} active session(s).`,
    });
  } catch (err) {
    console.error("Sign Out Everywhere Error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Failed to sign out of all sessions." });
  }
};

// ==================== WebAuthn / Passkeys ==================== //

exports.getPasskeyRegistrationOptions = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const options = await webauthnService.getRegistrationOptions(user);
    return res.json({ success: true, options });
  } catch (err) {
    console.error("Passkey Reg Options Error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.verifyPasskeyRegistration = async (req, res) => {
  try {
    const { attestationResponse } = req.body;
    const userId = req.user._id;

    const challenge = await webauthnService.getChallenge(userId, "challenge");
    const user = await User.findById(userId);
    const result = await webauthnService.verifyRegistration(
      user,
      attestationResponse,
      challenge,
    );

    if (result.verified && result.passkey) {
      user.passkeyCredentials.push(result.passkey);
      await user.save();
      return res.json({
        success: true,
        message: "Passkey registered successfully!",
      });
    }

    return res
      .status(400)
      .json({ success: false, message: "Passkey verification failed." });
  } catch (err) {
    console.error("Passkey Reg Verification Error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.getPasskeyAuthOptions = async (req, res) => {
  try {
    const { email } = req.body;
    const user = email
      ? await User.findOne({ email: email.trim().toLowerCase() })
      : null;
    const options = await webauthnService.getAuthenticationOptions(user);
    return res.json({ success: true, options, userId: user?._id });
  } catch (err) {
    console.error("Passkey Auth Options Error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.verifyPasskeyAuth = async (req, res) => {
  try {
    const { authResponse, email } = req.body;
    if (!email)
      return res
        .status(400)
        .json({ success: false, message: "Email is required" });

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+passkeyCredentials");
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found" });

    const challenge = await webauthnService.getChallenge(
      user._id,
      "auth_challenge",
    );
    const result = await webauthnService.verifyAuthentication(
      user,
      authResponse,
      challenge,
    );

    if (result.verified) {
      const accessToken = jwtUtils.createAccessToken(user._id);
      const fingerprint = anomalyService.computeFingerprint(req);
      const { familyId, tokenId } = await tokenFamilyService.createTokenFamily(
        user._id,
        fingerprint,
      );

      res.cookie("refreshToken", `${familyId}:${tokenId}`, cookieOptions);

      return res.json({
        success: true,
        message: "Passkey authentication successful.",
        accessToken,
        user: {
          id: user._id,
          email: user.email,
          displayName: user.displayName,
        },
      });
    }

    return res
      .status(401)
      .json({ success: false, message: "Passkey authentication failed." });
  } catch (err) {
    console.error("Passkey Auth Verification Error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ==================== Forgot / Reset Password ==================== //

exports.forgotPassword = async (req, res) => {
  try {
    let { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required.",
      });
    }

    email = String(email).trim().toLowerCase();

    const user = await User.findOne({ email });

    // Anti-enumeration: always return 200 even if user not found
    if (!user) {
      return res.status(200).json({
        success: true,
        message:
          "If an account exists with that email, a password reset link has been sent.",
      });
    }

    // Generate secure reset token + 1-hour expiry
    const resetToken = crypto.randomBytes(32).toString("hex");
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    // Send password reset email (non-blocking fallback)
    try {
      await emailService.sendPasswordResetEmail({
        to: user.email,
        displayName: user.displayName,
        resetUrl,
      });
    } catch (emailErr) {
      console.error("[ForgotPassword] Email send error:", emailErr.message);
    }

    logAction(
      user._id,
      "PASSWORD_RESET_REQUESTED",
      req,
      { email: user.email },
      true,
    ).catch(() => {});

    return res.status(200).json({
      success: true,
      message:
        "If an account exists with that email, a password reset link has been sent.",
      devResetUrl: process.env.NODE_ENV !== "production" ? resetUrl : undefined,
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Reset token and new password are required.",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long.",
      });
    }

    // HaveIBeenPwned breach check on new password
    try {
      const isBreached = await isPasswordBreached(password);
      if (isBreached) {
        return res.status(400).json({
          success: false,
          message:
            "This password has appeared in public security breaches. Please choose a stronger password.",
        });
      }
    } catch (breachErr) {
      // Non-critical — continue if breach API is unreachable
      console.warn("[ResetPassword] Breach check error:", breachErr.message);
    }

    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message:
          "Password reset link is invalid or has expired. Please request a new one.",
      });
    }

    // Update password (pre-save hook will hash it)
    user.password = password;
    user.passwordResetToken = null;
    user.passwordResetExpires = null;
    await user.save();

    // Invalidate all existing sessions for security
    await tokenFamilyService.signOutEverywhere(user._id);
    user.refreshTokens = [];
    await user.save();

    logAction(
      user._id,
      "PASSWORD_RESET_SUCCESS",
      req,
      { email: user.email },
      true,
    ).catch(() => {});

    // Send confirmation email (non-blocking)
    emailService
      .sendSecurityAlert({
        to: user.email,
        displayName: user.displayName,
        title: "Password Changed",
        message:
          "Your Pulse password was successfully reset. If you did not make this change, please contact support immediately.",
      })
      .catch((err) =>
        console.error(
          "[ResetPassword] Security alert email error:",
          err.message,
        ),
      );

    return res.status(200).json({
      success: true,
      message:
        "Password reset successfully. You can now log in with your new password.",
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal Server Error." });
  }
};
