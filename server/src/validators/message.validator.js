const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const sendMessageSchema = Joi.object({
  conversationId: Joi.string().regex(objectIdPattern).required(),
  text: Joi.string().max(4000).allow('', null).optional(),
  type: Joi.string().valid('text', 'image', 'file', 'video', 'audio').default('text'),
  fileUrl: Joi.string().uri().allow('', null).optional(),
  fileName: Joi.string().max(255).allow('', null).optional(),
  fileSize: Joi.number().integer().min(0).optional(),
  replyTo: Joi.string().regex(objectIdPattern).allow(null, '').optional(),
  encryptedPayload: Joi.object().unknown(true).optional(),
}).or('text', 'fileUrl', 'encryptedPayload');

const editMessageSchema = Joi.object({
  text: Joi.string().min(1).max(4000).required(),
});

const markAsReadSchema = Joi.object({
  conversationId: Joi.string().regex(objectIdPattern).required(),
  messageIds: Joi.array().items(Joi.string().regex(objectIdPattern)).optional(),
});

const forwardMessageSchema = Joi.object({
  targetConversationId: Joi.string().regex(objectIdPattern).required(),
});

const parseUrlSchema = Joi.object({
  url: Joi.string().uri({ scheme: ['http', 'https'] }).required(),
});

module.exports = {
  sendMessageSchema,
  editMessageSchema,
  markAsReadSchema,
  forwardMessageSchema,
  parseUrlSchema,
  validateSendMessage: validate(sendMessageSchema),
  validateEditMessage: validate(editMessageSchema),
  validateMarkAsRead: validate(markAsReadSchema),
  validateForwardMessage: validate(forwardMessageSchema),
  validateParseUrl: validate(parseUrlSchema),
};
