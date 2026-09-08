/**
 * Mongoose Encryption Plugin
 * Transparently encrypts specified fields before save and decrypts after find/init.
 */
const { encrypt, decrypt } = require('../services/crypto.service');

module.exports = function mongooseEncryptionPlugin(schema, options = {}) {
  const fields = options.fields || [];

  if (!fields.length) return;

  // Pre-save hook: Encrypt fields
  schema.pre('save', function (next) {
    fields.forEach((field) => {
      if (this.isModified(field) && this[field]) {
        this[field] = encrypt(this[field]);
      }
    });
    next();
  });

  // Post-init & Post-find hooks: Decrypt fields
  const decryptDoc = (doc) => {
    if (!doc) return;
    fields.forEach((field) => {
      if (doc[field]) {
        doc[field] = decrypt(doc[field]);
      }
    });
  };

  schema.post('init', decryptDoc);
  schema.post('findOne', decryptDoc);
  schema.post('find', function (docs) {
    if (Array.isArray(docs)) {
      docs.forEach(decryptDoc);
    }
  });
};
