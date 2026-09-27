/**
 * Pulse Platform — HMAC-SHA256 Webhook Verification
 * Source reference: server/src/integrations/github/GitHubAdapter.js
 * 
 * Why this is necessary:
 * When external platforms (GitHub, Stripe, Slack) send webhooks, anyone could forge 
 * a POST request to your endpoint. To prove authenticity, the provider signs the raw 
 * payload using your shared secret and attaches the signature to an HTTP header.
 * 
 * Key Security Highlights:
 * 1. Constant-time comparison: Normal string equality (`===`) exits early on the first
 *    differing character, allowing attackers to measure microscopic timing differences
 *    to guess the secret byte-by-byte (Timing Attack). `crypto.timingSafeEqual` prevents this.
 * 2. Buffer length check: `timingSafeEqual` throws an exception if Buffer lengths differ.
 *    We check lengths first to avoid unhandled crashes.
 */

const crypto = require('crypto');

/**
 * Verifies that an incoming webhook payload originated from GitHub and has not been tampered with.
 *
 * @param {string|Buffer} rawBody - Raw unparsed request body (must not be JSON.parsed beforehand)
 * @param {string} signature - The 'x-hub-signature-256' header value (format: 'sha256=...')
 * @param {string} secret - The shared webhook secret configured in GitHub
 * @returns {boolean} True if the signature matches cryptographically, false otherwise
 */
function verifyWebhookSignature(rawBody, signature, secret) {
  // Guard against missing inputs
  if (!rawBody || !signature || !secret) {
    return false;
  }

  // Compute the expected HMAC-SHA256 signature using the shared secret
  const expectedSignature = 'sha256=' + crypto
    .createHmac('sha256', secret)
    .update(rawBody)
    .digest('hex');

  try {
    const signatureBuffer = Buffer.from(signature, 'utf8');
    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

    // crypto.timingSafeEqual requires both buffers to have the exact same length.
    // If lengths differ, the signature is guaranteed to be invalid.
    if (signatureBuffer.length !== expectedBuffer.length) {
      return false;
    }

    // Compare both buffers in constant time to prevent side-channel timing attacks
    return crypto.timingSafeEqual(signatureBuffer, expectedBuffer);
  } catch (error) {
    // Failsafe: any buffer conversion or crypto error results in rejected verification
    return false;
  }
}

module.exports = { verifyWebhookSignature };

