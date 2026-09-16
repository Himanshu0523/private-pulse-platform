const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middleware/auth.middleware");
const {
  validateRegister,
  validateLogin,
  validateTwoFactorVerifySetup,
  validateTwoFactorVerifyLogin,
  validateResendVerification,
} = require("../validators/auth.validator");
const {
  loginLimiter,
  registerLimiter,
  passwordResetLimiter,
} = require("../middleware/rateLimiter");

const twoFactorController = require("../controllers/twoFactor.controller");
const emailVerificationController = require("../controllers/emailVerification.controller");

router.post('/register', registerLimiter, validateRegister, authController.register);
router.post('/login', loginLimiter, validateLogin, authController.login);
router.get('/me', authMiddleware, authController.getMe);
router.post('/logout', authMiddleware, authController.logout);
router.post('/signout-everywhere', authMiddleware, authController.signOutEverywhere);
router.post('/refresh', authController.refreshToken);
router.post('/forgot-password', passwordResetLimiter, authController.forgotPassword);
router.post('/reset-password', passwordResetLimiter, authController.resetPassword);

// WebAuthn / Passkeys Routes
router.post('/passkeys/register-options', authMiddleware, authController.getPasskeyRegistrationOptions);
router.post('/passkeys/register-verify', authMiddleware, authController.verifyPasskeyRegistration);
router.post('/passkeys/login-options', loginLimiter, authController.getPasskeyAuthOptions);
router.post('/passkeys/login-verify', loginLimiter, authController.verifyPasskeyAuth);

// 2FA Routes
router.post('/2fa/setup', authMiddleware, twoFactorController.setup2FA);
router.post('/2fa/verify-setup', authMiddleware, validateTwoFactorVerifySetup, twoFactorController.verifySetup2FA);
router.post('/2fa/verify-login', loginLimiter, validateTwoFactorVerifyLogin, twoFactorController.verify2FALogin);
router.post('/2fa/backup', authMiddleware, twoFactorController.regenerateBackupCodes);
router.post('/2fa/disable', authMiddleware, validateTwoFactorVerifySetup, twoFactorController.disable2FA);

// Email Verification Routes
router.get('/verify-email/:token', emailVerificationController.verifyEmail);
router.post('/resend-verification', passwordResetLimiter, validateResendVerification, emailVerificationController.resendVerification);

module.exports = router;