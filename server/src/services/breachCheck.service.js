/**
 * HaveIBeenPwned Breach Check Service
 * Uses k-Anonymity model (SHA-1 prefix match) to verify whether a password has been compromised in public data breaches.
 */
const crypto = require('crypto');

/**
 * Checks if a password has been leaked in public breaches.
 * Returns true if breached, false if clean.
 */
async function isPasswordBreached(password) {
  if (!password || typeof password !== 'string') return false;

  // Allow disabling breach check via environment variable (e.g. for staging/testing)
  if (process.env.ENABLE_PWNED_CHECK === 'false' || process.env.DISABLE_BREACH_CHECK === 'true') {
    return false;
  }

  try {
    const sha1 = crypto.createHash('sha1').update(password).digest('hex').toUpperCase();
    const prefix = sha1.slice(0, 5);
    const suffix = sha1.slice(5);

    const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { 'User-Agent': 'PrivatePulse-SecurityCheck/1.0' }
    });

    if (!response.ok) {
      console.warn('[BreachCheck] HIBP API responded with non-200 status:', response.status);
      return false; // Fail open to avoid blocking login/signup if HIBP API is down
    }

    const text = await response.text();
    const matches = text.split('\n');

    return matches.some((line) => {
      const [hashSuffix] = line.trim().split(':');
      return hashSuffix === suffix;
    });
  } catch (err) {
    console.error('[BreachCheck] Failed to verify password breach status:', err.message);
    return false; // Fail open on network errors
  }
}

module.exports = {
  isPasswordBreached
};
