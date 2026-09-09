const encryptionService = require('../src/services/credentialEncryption.service');

describe('Credential Encryption Service (AES-256-GCM)', () => {
  const context = {
    userId: 'user-123',
    workspaceId: 'workspace-456',
    integrationId: 'integration-789',
    purpose: 'ACCESS_TOKEN',
  };

  it('encrypts plaintext into GCM structure with ciphertext, IV, tag, and keyId', async () => {
    const plaintext = 'gho_secret_access_token_value_12345';
    const encrypted = await encryptionService.encrypt(plaintext, context);

    expect(encrypted).toBeDefined();
    expect(encrypted.ciphertext).toBeDefined();
    expect(encrypted.iv).toHaveLength(24); // 12 bytes hex
    expect(encrypted.tag).toHaveLength(32); // 16 bytes hex
    expect(encrypted.keyId).toBe('kms-key-v1');
    expect(encrypted.algorithm).toBe('aes-256-gcm');
  });

  it('decrypts encrypted payload back to original plaintext', async () => {
    const originalText = 'ghr_secret_refresh_token_value_67890';
    const encrypted = await encryptionService.encrypt(originalText, context);
    const decrypted = await encryptionService.decrypt(encrypted, context);

    expect(decrypted).toBe(originalText);
  });

  it('fails decryption if context or auth tag is corrupted', async () => {
    const originalText = 'secret_token';
    const encrypted = await encryptionService.encrypt(originalText, context);
    encrypted.tag = '00'.repeat(16); // Corrupt tag

    await expect(encryptionService.decrypt(encrypted, context)).rejects.toThrow();
  });
});
