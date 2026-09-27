const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const createDirectConversationSchema = Joi.object({
  userId: Joi.string().regex(objectIdPattern).required().messages({
    'string.pattern.base': 'Target userId must be a valid 24-character hex ObjectId',
    'any.required': 'Target userId is required',
  }),
});

const updateConversationSettingsSchema = Joi.object({
  disappearingMessagesDuration: Joi.number()
    .integer()
    .min(0)
    .max(31536000) // max 1 year in seconds
    .optional(),
  isEncrypted: Joi.boolean().optional(),
  isFavorite: Joi.boolean().optional(),
  listName: Joi.string().max(50).allow('').trim().optional(),
}).min(1);

const exportChatQuerySchema = Joi.object({
  format: Joi.string().valid('json', 'txt').default('json').optional(),
});

module.exports = {
  createDirectConversationSchema,
  updateConversationSettingsSchema,
  exportChatQuerySchema,
  validateCreateDirectConversation: validate(createDirectConversationSchema),
  validateUpdateConversationSettings: validate(updateConversationSettingsSchema),
  validateExportChatQuery: validate(exportChatQuerySchema, 'query'),
};
