const Joi = require('joi');
const { validate } = require('./validate');

const joinRoomSchema = Joi.object({
  roomCode: Joi.string().trim().alphanum().min(4).max(20).required(),
});

const updateRoomSettingsSchema = Joi.object({
  isMuted: Joi.boolean().optional(),
  videoAllowed: Joi.boolean().optional(),
  screenShareAllowed: Joi.boolean().optional(),
  chatEnabled: Joi.boolean().optional(),
  maxParticipants: Joi.number().integer().min(2).max(100).optional(),
}).min(1);

const instantRoomSchema = Joi.object({
  title: Joi.string().max(100).trim().optional(),
  type: Joi.string().valid('instant', 'scheduled', 'personal').default('instant'),
});

module.exports = {
  joinRoomSchema,
  updateRoomSettingsSchema,
  instantRoomSchema,
  validateJoinRoom: validate(joinRoomSchema),
  validateUpdateRoomSettings: validate(updateRoomSettingsSchema),
  validateInstantRoom: validate(instantRoomSchema),
};
