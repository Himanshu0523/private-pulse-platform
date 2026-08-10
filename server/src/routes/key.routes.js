const express = require('express');
const rateLimit = require('express-rate-limit');
const { storeUserPublicKey, getPublicKey } = require('../services/publicKey.service');
const authMiddleware = require('../middleware/auth.middleware'); // default export → no named 'authenticate'

const router = express.Router();

// Rate limit: 5 uploads per hour per authenticated user (keyed by user ID, not IP)
const keyUploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  // Skip the key generator entirely — use a store keyed on userId via a custom handler
  skip: (req) => !req.user, // skip if somehow unauthenticated (auth middleware catches this first)
  keyGenerator: (req) => `key_upload_${req.user._id}`,
  validate: { xForwardedForHeader: false }, // suppress IPv6 warning — userId is the key
  message: { message: 'Too many key uploads. Please try again in an hour.' },
});

// Validate JWK shape (P-256 ECDH public key)
function isValidEcdhJwk(jwk) {
  return (
    jwk &&
    jwk.kty === 'EC' &&
    jwk.crv === 'P-256' &&
    typeof jwk.x === 'string' && jwk.x.length > 0 &&
    typeof jwk.y === 'string' && jwk.y.length > 0
  );
}

// POST /api/keys/public — Upload or update public key
router.post('/public', authMiddleware, keyUploadLimiter, async (req, res, next) => {
  try {
    const { publicKey } = req.body;
    if (!publicKey || !isValidEcdhJwk(publicKey)) {
      return res.status(400).json({ message: 'Invalid public key JWK (must be EC P-256 with kty, crv, x, y)' });
    }
    await storeUserPublicKey(req.user._id, publicKey);
    res.json({ message: 'Public key stored successfully' });
  } catch (err) {
    next(err);
  }
});

// GET /api/keys/public/:userId — Retrieve a user's public key
router.get('/public/:userId', authMiddleware, async (req, res, next) => {
  try {
    const key = await getPublicKey(req.params.userId, 'web');
    if (!key) return res.status(404).json({ message: 'Public key not found for this user' });
    res.json({ publicKey: key });
  } catch (err) {
    next(err);
  }
});

module.exports = router;