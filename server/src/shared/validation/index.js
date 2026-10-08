exports.validateRequired = (obj, fields) => {
  const missing = fields.filter(f => !obj[f]);
  if (missing.length > 0) {
    throw new Error(`Missing required fields: ${missing.join(', ')}`);
  }
};
