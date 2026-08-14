/**
 * blindIndex.js — Client-Side Blind Indexing Crypto Utilities
 *
 * Implements the deterministic HMAC-SHA-256 token blinding pipeline.
 * All operations run in the browser via the Web Crypto API.
 * The server NEVER receives the salt or raw text.
 *
 * Pipeline:
 *   rawText
 *     → normalizeText()  → ["word1", "word2", ...]
 *     → computeBlindHash(token, saltKey) → "a3b1..." (hex)
 *     → buildBlindIndexes(text, saltKey) → ["a3b1...", "9e4c...", ...]
 */

// Stop-words to strip out during normalization (English)
const STOP_WORDS = new Set([
  'a','an','the','and','or','but','in','on','at','to','for','of','with',
  'by','from','as','is','are','was','were','be','been','being','have',
  'has','had','do','does','did','will','would','could','should','may',
  'might','shall','can','that','this','these','those','it','its','i',
  'me','my','we','our','you','your','he','she','they','them','his','her',
  'their','not','no','nor','so','yet','both','either','neither','also',
]);

/**
 * Normalizes a raw message body into an array of unique searchable tokens.
 *
 * Steps:
 *  1. Lowercase
 *  2. Strip URLs, HTML tags, emoji shortcodes
 *  3. Replace punctuation/special chars with spaces
 *  4. Split on whitespace
 *  5. Remove stop-words, single-char tokens, and pure-number tokens
 *  6. Deduplicate
 *
 * @param {string} text - Raw message body (plaintext, before encryption)
 * @returns {string[]} Array of unique normalized tokens
 */
export function normalizeText(text) {
  if (!text || typeof text !== 'string') return [];

  let normalized = text
    .toLowerCase()
    // Strip URLs
    .replace(/https?:\/\/[^\s]+/g, ' ')
    // Strip HTML/markdown tags
    .replace(/<[^>]+>/g, ' ')
    // Replace punctuation and special chars with spaces
    .replace(/[^a-z0-9\s]/g, ' ')
    // Collapse whitespace
    .replace(/\s+/g, ' ')
    .trim();

  const tokens = normalized.split(' ').filter(token => {
    if (!token) return false;
    if (token.length < 2) return false;          // skip single chars
    if (STOP_WORDS.has(token)) return false;     // skip filler words
    if (/^\d+$/.test(token)) return false;       // skip pure numbers (optional: remove if you want to index numbers)
    return true;
  });

  // Deduplicate while preserving order
  return [...new Set(tokens)];
}

/**
 * Imports a raw 32-byte workspace salt as a non-extractable HMAC-SHA-256 key.
 *
 * @param {Uint8Array} rawSaltBytes - 32-byte workspace salt
 * @returns {Promise<CryptoKey>}
 */
export async function importHmacKey(rawSaltBytes) {
  return crypto.subtle.importKey(
    'raw',
    rawSaltBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,           // non-extractable
    ['sign']
  );
}

/**
 * Computes a deterministic HMAC-SHA-256 blind hash for a single token.
 *
 * @param {string} token - Normalized text token (e.g. "timeline")
 * @param {CryptoKey} hmacKey - Pre-imported HMAC key from importHmacKey()
 * @returns {Promise<string>} 64-character lowercase hex string
 */
export async function computeBlindHash(token, hmacKey) {
  const enc = new TextEncoder();
  const signature = await crypto.subtle.sign(
    'HMAC',
    hmacKey,
    enc.encode(token)
  );
  // Convert ArrayBuffer to hex string
  return Array.from(new Uint8Array(signature))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Full pipeline: normalizes text and returns an array of blind hash tokens.
 * This is called before encrypting a message, operating on the plaintext.
 *
 * @param {string} rawText - The message's plaintext body
 * @param {CryptoKey} hmacKey - Workspace HMAC key from importHmacKey()
 * @returns {Promise<string[]>} Array of 64-char hex blind hash strings
 */
export async function buildBlindIndexes(rawText, hmacKey) {
  const tokens = normalizeText(rawText);
  if (tokens.length === 0) return [];

  const hashes = await Promise.all(
    tokens.map(token => computeBlindHash(token, hmacKey))
  );

  return hashes;
}

/**
 * Convenience: hash a single search term for a search query.
 * Applies the same normalization to the search input.
 *
 * @param {string} searchTerm - Raw user search input (e.g. "Timeline")
 * @param {CryptoKey} hmacKey - Workspace HMAC key
 * @returns {Promise<string|null>} Blind hash hex, or null if term is a stop-word/empty
 */
export async function hashSearchTerm(searchTerm, hmacKey) {
  const tokens = normalizeText(searchTerm);
  if (tokens.length === 0) return null;
  // Use only the first meaningful token for single-term search
  return computeBlindHash(tokens[0], hmacKey);
}
