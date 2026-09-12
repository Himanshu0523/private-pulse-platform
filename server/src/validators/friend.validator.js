const Joi = require('joi');
const { validate, objectIdPattern } = require('./validate');

const sendRequestSchema = Joi.object({
  recipientId: Joi.string().regex(objectIdPattern).required(),
});

const requestIdSchema = Joi.object({
  requestId: Joi.string().regex(objectIdPattern).required(),
});

const removeFriendSchema = Joi.object({
  friendId: Joi.string().regex(objectIdPattern).required(),
});

const blockUserSchema = Joi.object({
  userId: Joi.string().regex(objectIdPattern).required(),
});

module.exports = {
  sendRequestSchema,
  requestIdSchema,
  removeFriendSchema,
  blockUserSchema,
  validateSendRequest: validate(sendRequestSchema),
  validateRequestId: validate(requestIdSchema),
  validateRemoveFriend: validate(removeFriendSchema),
  validateBlockUser: validate(blockUserSchema),
};
