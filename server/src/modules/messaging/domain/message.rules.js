/**
 * Messaging Domain Rules & Business Invariants
 */

const MAX_MESSAGE_LENGTH = 10000;
const ALLOWED_ATTACHMENT_TYPES = ['image', 'video', 'audio', 'file', 'code'];

/**
 * Validates message content against domain length and format rules.
 */
function validateMessageContent(content) {
  if (!content && content !== '') {
    return { valid: false, error: 'Message content is required.' };
  }
  if (typeof content === 'string' && content.length > MAX_MESSAGE_LENGTH) {
    return { valid: false, error: `Message content exceeds maximum allowed length of ${MAX_MESSAGE_LENGTH} characters.` };
  }
  return { valid: true };
}

/**
 * Validates attachment payload structure.
 */
function validateAttachment(attachment) {
  if (!attachment || typeof attachment !== 'object') {
    return { valid: false, error: 'Invalid attachment object.' };
  }
  if (attachment.type && !ALLOWED_ATTACHMENT_TYPES.includes(attachment.type)) {
    return { valid: false, error: `Attachment type '${attachment.type}' is not supported.` };
  }
  return { valid: true };
}

module.exports = {
  MAX_MESSAGE_LENGTH,
  ALLOWED_ATTACHMENT_TYPES,
  validateMessageContent,
  validateAttachment,
};
