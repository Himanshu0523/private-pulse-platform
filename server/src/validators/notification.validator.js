const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const notificationParamSchema = Joi.object({
  notificationId: Joi.string().regex(objectIdPattern).required(),
});

const notificationQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  read: Joi.boolean().optional(),
});

module.exports = {
  notificationParamSchema,
  notificationQuerySchema,
  validateNotificationId: validate(notificationParamSchema, 'params'),
  validateNotificationQuery: validate(notificationQuerySchema, 'query'),
};
