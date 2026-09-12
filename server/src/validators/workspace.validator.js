const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const createWorkspaceSchema = Joi.object({
  name: Joi.string().min(2).max(80).trim().required(),
  logo: Joi.string().uri().allow(null, '').optional(),
});

const updateWorkspaceSchema = Joi.object({
  name: Joi.string().min(2).max(80).trim().optional(),
  logo: Joi.string().uri().allow(null, '').optional(),
  settings: Joi.object().unknown(true).optional(),
}).min(1);

const updateMemberRoleSchema = Joi.object({
  role: Joi.string().valid('owner', 'admin', 'moderator', 'member', 'guest').required(),
});

const createInviteSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase(),
  role: Joi.string().valid('admin', 'moderator', 'member', 'guest').default('member'),
});

const acceptInviteSchema = Joi.object({
  token: Joi.string().trim().required(),
});

const workspaceSearchSchema = Joi.object({
  blindToken: Joi.string().regex(/^[0-9a-fA-F]{64}$/).optional(),
  query: Joi.string().max(200).optional(),
  limit: Joi.number().integer().min(1).max(100).default(50),
});

module.exports = {
  createWorkspaceSchema,
  updateWorkspaceSchema,
  updateMemberRoleSchema,
  createInviteSchema,
  acceptInviteSchema,
  workspaceSearchSchema,
  validateCreateWorkspace: validate(createWorkspaceSchema),
  validateUpdateWorkspace: validate(updateWorkspaceSchema),
  validateUpdateMemberRole: validate(updateMemberRoleSchema),
  validateCreateInvite: validate(createInviteSchema),
  validateAcceptInvite: validate(acceptInviteSchema),
  validateWorkspaceSearch: validate(workspaceSearchSchema),
};
