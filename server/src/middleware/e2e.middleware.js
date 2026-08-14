const MAX_CIPHERTEXT_SIZE = 1024 * 1024; // 1 MB

/**
 * REST middleware — validates E2EE message fields on HTTP requests.
 */
function validateEncryptedPayload(req, res, next) {
  try {
    const isEnc = req.body.isEncrypted === true || req.body.isEncrypted === 'true';
    if (!isEnc) return next();

    const { ciphertext, encryptedKey, iv, keyIv, algorithm } = req.body;
    if (!ciphertext || !encryptedKey || !iv || !keyIv) {
      return res.status(400).json({ message: 'Missing encrypted message fields' });
    }
    if (algorithm !== 'AES-GCM') {
      return res.status(400).json({ message: 'Unsupported encryption algorithm' });
    }
    if (Buffer.byteLength(ciphertext, 'base64') > MAX_CIPHERTEXT_SIZE) {
      return res.status(413).json({ message: 'Ciphertext too large' });
    }
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Socket.IO helper — call inside a socket event handler to validate E2EE payload.
 * Throws on invalid payload.
 */
function validateEncryptedPayloadObject(data) {
  const isEnc = data.isEncrypted === true || data.isEncrypted === 'true';
  if (!isEnc) return;

  if (!data.ciphertext || !data.encryptedKey || !data.iv || !data.keyIv) {
    throw new Error('Missing encrypted message fields (ciphertext, encryptedKey, iv, keyIv)');
  }
  if (data.algorithm !== 'AES-GCM') {
    throw new Error('Unsupported encryption algorithm');
  }
  // ciphertext arrives as base64 string from client
  const byteLength = Buffer.byteLength(data.ciphertext, 'base64');
  if (byteLength > MAX_CIPHERTEXT_SIZE) {
    throw new Error('Ciphertext too large (max 1 MB)');
  }
}

module.exports = { validateEncryptedPayload, validateEncryptedPayloadObject };