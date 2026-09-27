const Joi = require('joi');
const { validate } = require('./validate');

const registerSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase(),
  password: Joi.string().min(6).max(128).required().messages({
    'string.min': 'Password must be at least 6 characters long',
  }),
  displayName: Joi.string().min(2).max(60).trim().required(),
}).unknown(true);

const loginSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase(),
  password: Joi.string().min(6).max(128).required().messages({
    'string.min': 'Password must be at least 6 characters long',
    'string.max': 'Password must not exceed 128 characters',
  }),
}).unknown(true);

const twoFactorVerifySetupSchema = Joi.object({
  token: Joi.string().trim().required().messages({
    'any.required': '2FA verification code is required',
  }),
});

const twoFactorVerifyLoginSchema = Joi.object({
  tempToken: Joi.string().trim().required(),
  code: Joi.string().trim().optional(),
  token: Joi.string().trim().optional(),
  isBackupCode: Joi.boolean().optional(),
}).or('code', 'token');

const resendVerificationSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase(),
});

const passkeyLoginOptionsSchema = Joi.object({
  email: Joi.string().email().optional().trim().lowercase(),
});

module.exports = {
  registerSchema,
  loginSchema,
  twoFactorVerifySetupSchema,
  twoFactorVerifyLoginSchema,
  resendVerificationSchema,
  passkeyLoginOptionsSchema,
  validateRegister: validate(registerSchema),
  validateLogin: validate(loginSchema),
  validateTwoFactorVerifySetup: validate(twoFactorVerifySetupSchema),
  validateTwoFactorVerifyLogin: validate(twoFactorVerifyLoginSchema),
  validateResendVerification: validate(resendVerificationSchema),
};
