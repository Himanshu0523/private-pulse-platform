const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const semanticSearchSchema = Joi.object({
  q: Joi.string().min(1).max(500).trim().required(),
  limit: Joi.number().integer().min(1).max(100).default(20),
  conversationId: Joi.string().regex(objectIdPattern).optional(),
  workspaceId: Joi.string().regex(objectIdPattern).optional(),
});

const advancedSearchSchema = Joi.object({
  q: Joi.string().max(500).trim().allow('').optional(),
  from: Joi.string().regex(objectIdPattern).optional(),
  in: Joi.string().regex(objectIdPattern).optional(),
  before: Joi.date().iso().optional(),
  after: Joi.date().iso().optional(),
  has: Joi.string().valid('link', 'file', 'image', 'code').optional(),
  pinned: Joi.boolean().optional(),
  workspaceId: Joi.string().regex(objectIdPattern).optional(),
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
});

const autocompleteSchema = Joi.object({
  q: Joi.string().min(1).max(100).trim().required(),
});

module.exports = {
  semanticSearchSchema,
  advancedSearchSchema,
  autocompleteSchema,
  validateSemanticSearch: validate(semanticSearchSchema, 'query'),
  validateAdvancedSearch: validate(advancedSearchSchema, 'query'),
  validateAutocomplete: validate(autocompleteSchema, 'query'),
};
