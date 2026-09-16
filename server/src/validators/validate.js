const Joi = require('joi');

/**
 * Higher-order middleware to validate incoming request data using Joi schemas.
 * @param {Joi.Schema} schema - The Joi schema
 * @param {'body'|'params'|'query'} [target='body'] - The req property to validate
 */
const validate = (schema, target = 'body') => {
  return (req, res, next) => {
    const dataToValidate = req[target] || {};
    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
      stripUnknown: false,
    });

    if (error) {
      const details = error.details.map((detail) => detail.message.replace(/['"]/g, ''));
      console.warn('[Validation] Failed on', req.method, req.originalUrl, '| Errors:', details.join('; '));
      return res.status(400).json({
        success: false,
        message: details[0] || 'Validation failed',
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request data',
          details,
        },
      });
    }

    // Replace target with validated & sanitized value
    req[target] = value;
    next();
  };
};

const objectIdPattern = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = (fieldName = 'id') =>
  Joi.object({
    [fieldName]: Joi.string().regex(objectIdPattern).required().messages({
      'string.pattern.base': `${fieldName} must be a valid 24-character hex ObjectId`,
      'any.required': `${fieldName} is required`,
    }),
  }).unknown(true);

const validateObjectId = (paramName = 'id') => validate(objectIdSchema(paramName), 'params');

module.exports = {
  validate,
  validateObjectId,
  objectIdPattern,
};
