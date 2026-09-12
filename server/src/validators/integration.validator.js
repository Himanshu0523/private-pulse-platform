const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const createRoutingRuleSchema = Joi.object({
  workspaceId: Joi.string().regex(objectIdPattern).required(),
  integrationId: Joi.string().regex(objectIdPattern).required(),
  externalResourceType: Joi.string().valid('repository', 'project', 'organization', 'service').default('repository'),
  externalResourceId: Joi.string().trim().required(),
  channelId: Joi.string().regex(objectIdPattern).required(),
  allowedEventTypes: Joi.array().items(Joi.string().trim()).default([]),
});

const updateRoutingRuleSchema = Joi.object({
  externalResourceType: Joi.string().valid('repository', 'project', 'organization', 'service').optional(),
  externalResourceId: Joi.string().trim().optional(),
  channelId: Joi.string().regex(objectIdPattern).optional(),
  allowedEventTypes: Joi.array().items(Joi.string().trim()).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

const connectIntegrationSchema = Joi.object({
  catalogId: Joi.string().regex(objectIdPattern).required(),
  config: Joi.object().unknown(true).optional(),
  channelId: Joi.string().regex(objectIdPattern).optional(),
});

const updateIntegrationSchema = Joi.object({
  config: Joi.object().unknown(true).optional(),
  channelId: Joi.string().regex(objectIdPattern).allow(null).optional(),
  isActive: Joi.boolean().optional(),
}).min(1);

module.exports = {
  createRoutingRuleSchema,
  updateRoutingRuleSchema,
  connectIntegrationSchema,
  updateIntegrationSchema,
  validateCreateRoutingRule: validate(createRoutingRuleSchema),
  validateUpdateRoutingRule: validate(updateRoutingRuleSchema),
  validateConnectIntegration: validate(connectIntegrationSchema),
  validateUpdateIntegration: validate(updateIntegrationSchema),
};
