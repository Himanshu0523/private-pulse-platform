/**
 * Pulse Platform — Production Code Sample: HMAC-SHA256 Webhook Verification
 * Extracted from: server/src/integrations/github/GitHubAdapter.js
 * 
 * Demonstrates:
 * - Constant-time signature comparison using crypto.timingSafeEqual.
 * - Defense against timing attacks on webhook signature headers.
 * - Length verification to avoid Buffer length mismatch exceptions.
 */

const crypto = require('crypto');

/**
 * Validate GitHub webhook X-Hub-Signature-256 against secret and raw request body.
 * @param {string|Buffer} rawBody - Unparsed raw HTTP request payload
 * @param {string} signature - Header value (e.g. 'sha256=abc123...')
 * @param {string} secret - Shared webhook secret
 * @returns {boolean} True if signature is cryptographically valid
 */
function verifyWebhookSignature(rawBody, signature, secret) {
  if (!signature || !secret || !rawBody) {
    return false;
  }

  const expected = 'sha256=' + crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  try {
    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);

    // Timing-attack safe: compare length first, then use timingSafeEqual
    if (sigBuf.length !== expBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(sigBuf, expBuf);
  } catch {
    return false;
  }
}

module.exports = { verifyWebhookSignature };
