const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const uploadFileSchema = Joi.object({
  conversationId: Joi.string().regex(objectIdPattern).required(),
  description: Joi.string().max(500).allow('', null).optional(),
});

const getUploadUrlSchema = Joi.object({
  conversationId: Joi.string().regex(objectIdPattern).required(),
  fileName: Joi.string().min(1).max(255).required(),
  fileSize: Joi.number().integer().min(1).max(100 * 1024 * 1024).required(), // 100MB max
  mimeType: Joi.string().trim().required(),
});

const confirmUploadSchema = Joi.object({
  fileId: Joi.string().regex(objectIdPattern).required(),
});

const fileParamSchema = Joi.object({
  fileId: Joi.string().regex(objectIdPattern).required(),
});

module.exports = {
  uploadFileSchema,
  getUploadUrlSchema,
  confirmUploadSchema,
  fileParamSchema,
  validateUploadFile: validate(uploadFileSchema),
  validateGetUploadUrl: validate(getUploadUrlSchema),
  validateConfirmUpload: validate(confirmUploadSchema),
  validateFileId: validate(fileParamSchema, 'params'),
};
