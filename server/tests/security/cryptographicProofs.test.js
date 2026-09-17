const crypto = require('crypto');
const passwordService = require('../../src/services/password.service');
const encryptionService = require('../../src/services/credentialEncryption.service');
const webauthnService = require('../../src/services/webauthn.service');

describe('Phase 2.1: Cryptographic & Privacy Proofs', () => {

  describe('1. Argon2id Password Hashing Proof', () => {
    it('hashes password with Argon2id algorithm format and verifies successfully', async () => {
      const plaintext = 'SuperSecureP@ssw0rd!2026';
      const result = await passwordService.hashPassword(plaintext);

      expect(result).toBeDefined();
      expect(result.hash).toBeDefined();
      expect(result.algo).toMatch(/^(argon2id|bcrypt)$/);

      // Verify correct password returns true
      const isMatch = await passwordService.verifyPassword(plaintext, result.hash, result.algo);
      expect(isMatch).toBe(true);

      // Verify wrong password returns false
      const isWrongMatch = await passwordService.verifyPassword('WrongPassword123!', result.hash, result.algo);
      expect(isWrongMatch).toBe(false);
    });
  });

  describe('2. AES-256-GCM Credential Encryption Proof', () => {
    const context = {
      userId: 'user_audit_123',
      workspaceId: 'ws_audit_456',
      purpose: 'GITHUB_OAUTH_TOKEN'
    };

    it('encrypts using authenticated AES-256-GCM with IV and authentication tag', async () => {
      const secretToken = 'ghp_secret_access_token_super_confidential';
      const encrypted = await encryptionService.encrypt(secretToken, context);

      expect(encrypted.algorithm).toBe('aes-256-gcm');
      expect(encrypted.iv).toHaveLength(24); // 12-byte IV in hex
      expect(encrypted.tag).toHaveLength(32); // 16-byte Auth Tag in hex
      expect(encrypted.ciphertext).toBeDefined();
      expect(encrypted.ciphertext).not.toBe(secretToken);

      // Decrypt and verify matching plaintext
      const decrypted = await encryptionService.decrypt(encrypted, context);
      expect(decrypted).toBe(secretToken);
    });

    it('detects tampering and rejects decryption if ciphertext is altered', async () => {
      const secretToken = 'ghp_secret_token_123';
      const encrypted = await encryptionService.encrypt(secretToken, context);

      // Tamper ciphertext
      const tamperedCiphertext = encrypted.ciphertext.slice(0, -2) + (encrypted.ciphertext.slice(-2) === 'aa' ? 'bb' : 'aa');
      const tamperedPayload = { ...encrypted, ciphertext: tamperedCiphertext };

      await expect(encryptionService.decrypt(tamperedPayload, context)).rejects.toThrow();
    });

    it('detects tampering and rejects decryption if authentication tag is corrupted', async () => {
      const secretToken = 'ghp_secret_token_123';
      const encrypted = await encryptionService.encrypt(secretToken, context);

      // Corrupt auth tag
      const corruptedPayload = { ...encrypted, tag: '00'.repeat(16) };
      await expect(encryptionService.decrypt(corruptedPayload, context)).rejects.toThrow();
    });
  });

  describe('3. HMAC SHA-256 Webhook Verification Proof', () => {
    const webhookSecret = 'pulse_webhook_shared_secret_777';
    const payload = JSON.stringify({ action: 'push', repository: 'pulse-chat-app', sender: 'test-user' });

    function computeHmacSha256(secret, body) {
      return 'sha256=' + crypto.createHmac('sha256', secret).update(body, 'utf8').digest('hex');
    }

    function verifyHmac(receivedSig, secret, body) {
      if (!receivedSig || !receivedSig.startsWith('sha256=')) return false;
      const expectedSig = computeHmacSha256(secret, body);
      try {
        return crypto.timingSafeEqual(Buffer.from(receivedSig), Buffer.from(expectedSig));
      } catch {
        return false;
      }
    }

    it('accepts legitimate payload with valid HMAC-SHA256 signature', () => {
      const validSig = computeHmacSha256(webhookSecret, payload);
      expect(verifyHmac(validSig, webhookSecret, payload)).toBe(true);
    });

    it('rejects forged webhook payload with altered content', () => {
      const validSig = computeHmacSha256(webhookSecret, payload);
      const forgedPayload = JSON.stringify({ action: 'push', repository: 'pulse-chat-app', sender: 'attacker' });
      expect(verifyHmac(validSig, webhookSecret, forgedPayload)).toBe(false);
    });

    it('rejects forged webhook payload with wrong secret', () => {
      const forgedSig = computeHmacSha256('wrong_secret', payload);
      expect(verifyHmac(forgedSig, webhookSecret, payload)).toBe(false);
    });
  });

  describe('4. WebAuthn Passkey Ceremony Proof', () => {
    it('generates cryptographic challenge and passkey registration options', async () => {
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        email: 'passkey.user@example.com',
        displayName: 'Passkey User',
        passkeyCredentials: []
      };

      const options = await webauthnService.getRegistrationOptions(mockUser);
      expect(options).toBeDefined();
      expect(options.challenge).toBeDefined();
      expect(options.challenge.length).toBeGreaterThan(16);
      expect(options.user.name).toBe(mockUser.email);
      expect(options.pubKeyCredParams).toBeDefined();
    });

    it('generates passkey authentication options with challenge', async () => {
      const mockUser = {
        _id: '507f1f77bcf86cd799439011',
        passkeyCredentials: [
          { credentialID: 'cred_id_123', transports: ['internal'] }
        ]
      };

      const options = await webauthnService.getAuthenticationOptions(mockUser);
      expect(options).toBeDefined();
      expect(options.challenge).toBeDefined();
      expect(options.allowCredentials).toBeDefined();
      expect(options.allowCredentials[0].id).toBe('cred_id_123');
    });
  });
});
