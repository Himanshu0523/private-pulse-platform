const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const smartSearchSchema = Joi.object({
  query: Joi.string().min(1).max(500).trim().required(),
  conversationId: Joi.string().regex(objectIdPattern).optional(),
  friendId: Joi.string().regex(objectIdPattern).optional(),
  dateRange: Joi.object({
    start: Joi.date().iso().optional(),
    end: Joi.date().iso().optional(),
  }).optional(),
  limit: Joi.number().integer().min(1).max(50).default(20),
});

const smartComposeSchema = Joi.object({
  message: Joi.string().min(1).max(4000).trim().required(),
  tone: Joi.string().valid('professional', 'friendly', 'concise', 'casual').optional(),
});

const aiConversationParamSchema = Joi.object({
  conversationId: Joi.string().regex(objectIdPattern).required(),
});

const aiMessageParamSchema = Joi.object({
  messageId: Joi.string().regex(objectIdPattern).required(),
});

module.exports = {
  smartSearchSchema,
  smartComposeSchema,
  validateSmartSearch: validate(smartSearchSchema),
  validateSmartCompose: validate(smartComposeSchema),
  validateAiConversationParam: validate(aiConversationParamSchema, 'params'),
  validateAiMessageParam: validate(aiMessageParamSchema, 'params'),
};
