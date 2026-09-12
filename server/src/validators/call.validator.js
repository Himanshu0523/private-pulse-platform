const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const callParamSchema = Joi.object({
  callId: Joi.string().regex(objectIdPattern).required(),
});

const callHistoryQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

module.exports = {
  callParamSchema,
  callHistoryQuerySchema,
  validateCallId: validate(callParamSchema, 'params'),
  validateCallHistoryQuery: validate(callHistoryQuerySchema, 'query'),
};
