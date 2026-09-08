const Joi = require('joi');

const registerSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase(),
  password: Joi.string().min(8).required(),
  displayName: Joi.string().min(2).max(50).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required().trim().lowercase(),
  password: Joi.string().required(),
});

const updateProfileSchema = Joi.object({
  displayName: Joi.string().min(2).max(50),
  bio: Joi.string().max(200),
});

const settingsSchema = Joi.object({
  settings: Joi.object({
    notifications: Joi.object({
      email: Joi.boolean(),
      push: Joi.boolean(),
      dnd: Joi.object({
        enabled: Joi.boolean(),
        start: Joi.string(),
        end: Joi.string(),
      }),
      digest: Joi.object({
        enabled: Joi.boolean(),
        time: Joi.string(),
        lastSent: Joi.date(),
      }),
      keywords: Joi.array().items(Joi.string()),
      mutedConversations: Joi.array().items(Joi.string()),
      mutedRooms: Joi.array().items(Joi.string()),
    }).unknown(true),
    privacy: Joi.object({
      profileVisibility: Joi.string().valid('public', 'friends', 'private'),
    }).unknown(true),
    theme: Joi.string().valid('light', 'dark'),
  }).unknown(true).required(),
});

const validate = (schema) => {
  return (req, res, next) => {

    // console.log("JOI VALIDATOR : " , req.body);
    const { error, value } = schema.validate(req.body, { abortEarly: false });

    // console.log("JOI VALIDATOR VALUE : " , value);
    
    if (error) {
      // console.log("JOI VALIDATOR ERROR : " , error);
      const errors = error.details.map(detail => detail.message);
      return res.status(400).json({ success: false, errors });
    }
    req.body = value; // replace with sanitized values
    next();
  };
};



module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  settingsSchema,
  validate,
};