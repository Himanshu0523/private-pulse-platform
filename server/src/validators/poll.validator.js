const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const createPollSchema = Joi.object({
  conversationId: Joi.string().regex(objectIdPattern).required(),
  question: Joi.string().min(2).max(500).trim().required(),
  options: Joi.array().items(Joi.string().min(1).max(200).trim()).min(2).max(20).required(),
  allowMultiple: Joi.boolean().optional(),
  isAnonymous: Joi.boolean().optional(),
  endsAt: Joi.date().iso().allow(null).optional(),
});

const votePollSchema = Joi.object({
  optionIds: Joi.array().items(Joi.string().regex(objectIdPattern)).min(1).required(),
});

const pollParamSchema = Joi.object({
  pollId: Joi.string().regex(objectIdPattern).required(),
});

module.exports = {
  createPollSchema,
  votePollSchema,
  pollParamSchema,
  validateCreatePoll: validate(createPollSchema),
  validateVotePoll: validate(votePollSchema),
  validatePollId: validate(pollParamSchema, 'params'),
};
