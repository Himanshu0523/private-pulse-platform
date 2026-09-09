const express = require("express");
const router = express.Router();

const authController = require("../controllers/auth.controller");
const authMiddleware = require("../middleware/auth.middleware");
const { validate, registerSchema, loginSchema } = require('../validators/user.validator');



const twoFactorController = require("../controllers/twoFactor.controller");
const emailVerificationController = require("../controllers/emailVerification.controller");

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.get('/me', authMiddleware, authController.getMe);
router.post('/logout', authMiddleware, authController.logout);
router.post('/signout-everywhere', authMiddleware, authController.signOutEverywhere);
router.post('/refresh', authController.refreshToken);

// WebAuthn / Passkeys Routes
router.post('/passkeys/register-options', authMiddleware, authController.getPasskeyRegistrationOptions);
router.post('/passkeys/register-verify', authMiddleware, authController.verifyPasskeyRegistration);
router.post('/passkeys/login-options', authController.getPasskeyAuthOptions);
router.post('/passkeys/login-verify', authController.verifyPasskeyAuth);

// 2FA Routes
router.post('/2fa/setup', authMiddleware, twoFactorController.setup2FA);
router.post('/2fa/verify-setup', authMiddleware, twoFactorController.verifySetup2FA);
router.post('/2fa/verify-login', twoFactorController.verify2FALogin);
router.post('/2fa/backup', authMiddleware, twoFactorController.regenerateBackupCodes);
router.post('/2fa/disable', authMiddleware, twoFactorController.disable2FA);

// Email Verification Routes
router.get('/verify-email/:token', emailVerificationController.verifyEmail);
router.post('/resend-verification', emailVerificationController.resendVerification);

module.exports = router;