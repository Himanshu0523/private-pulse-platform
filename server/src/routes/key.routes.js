const express = require('express');
const { storeUserPublicKey, getPublicKey } = require('../services/publicKey.service');
const authMiddleware = require('../middleware/auth.middleware');
const { keyUploadLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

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
    if (!key) {
      return res.status(200).json({
        success: true,
        publicKey: null,
        initialized: false,
        message: 'Public key not found for this user',
      });
    }
    res.json({ success: true, publicKey: key, initialized: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;