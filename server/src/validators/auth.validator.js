const Joi = require('joi');
const { validate } = require('./validate');

const registerSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase(),
  password: Joi.string().min(8).max(128).required().messages({
    'string.min': 'Password must be at least 8 characters long',
  }),
  displayName: Joi.string().min(2).max(60).trim().required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase(),
  password: Joi.string().required(),
});

const twoFactorVerifySchema = Joi.object({
  token: Joi.string().trim().required().messages({
    'any.required': '2FA verification code or backup code is required',
  }),
  tempToken: Joi.string().trim().optional(),
});

const resendVerificationSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase(),
});

const passkeyLoginOptionsSchema = Joi.object({
  email: Joi.string().email().optional().trim().lowercase(),
});

module.exports = {
  registerSchema,
  loginSchema,
  twoFactorVerifySchema,
  resendVerificationSchema,
  passkeyLoginOptionsSchema,
  validateRegister: validate(registerSchema),
  validateLogin: validate(loginSchema),
  validateTwoFactorVerify: validate(twoFactorVerifySchema),
  validateResendVerification: validate(resendVerificationSchema),
};
