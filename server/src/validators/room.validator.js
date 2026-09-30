const Joi = require('joi');
const { validate } = require('./validate');

const joinRoomSchema = Joi.object({
  roomCode: Joi.string().trim().alphanum().min(4).max(20).required(),
  passcode: Joi.string().allow('').optional(),
});

const updateRoomSettingsSchema = Joi.object({
  maxParticipants: Joi.number().integer().min(2).max(200).optional(),
  settings: Joi.object({
    allowScreenShare: Joi.boolean().optional(),
    allowWhiteboard: Joi.boolean().optional(),
    allowChat: Joi.boolean().optional(),
    locked: Joi.boolean().optional(),
    muteOnEntry: Joi.boolean().optional(),
    videoOffOnEntry: Joi.boolean().optional(),
    waitingRoom: Joi.boolean().optional(),
    passcode: Joi.string().allow('').optional(),
  }).optional(),
}).min(1);

const instantRoomSchema = Joi.object({
  title: Joi.string().max(100).trim().optional(),
  type: Joi.string().valid('instant', 'scheduled', 'personal').default('instant'),
  maxParticipants: Joi.number().integer().min(2).max(200).optional(),
});

module.exports = {
  joinRoomSchema,
  updateRoomSettingsSchema,
  instantRoomSchema,
  validateJoinRoom: validate(joinRoomSchema),
  validateUpdateRoomSettings: validate(updateRoomSettingsSchema),
  validateInstantRoom: validate(instantRoomSchema),
};
