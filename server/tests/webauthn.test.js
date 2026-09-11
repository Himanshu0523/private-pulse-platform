const webauthnService = require('../src/services/webauthn.service');
const mongoose = require('mongoose');

describe('WebAuthn Service', () => {
  const mockUser = {
    _id: new mongoose.Types.ObjectId(),
    email: 'testuser@pulseapp.com',
    displayName: 'Test User',
    passkeyCredentials: [],
  };

  test('should generate valid registration options with challenge', async () => {
    const options = await webauthnService.getRegistrationOptions(mockUser);
    expect(options).toBeDefined();
    expect(options.challenge).toBeDefined();
    expect(typeof options.challenge).toBe('string');
    expect(options.rp.name).toBe('Private Pulse Platform');
    expect(options.user.name).toBe(mockUser.email);

    // Verify challenge retrieval from memory cache
    const storedChallenge = await webauthnService.getChallenge(mockUser._id.toString(), 'challenge');
    expect(storedChallenge).toBe(options.challenge);
  });

  test('should generate valid authentication options', async () => {
    const options = await webauthnService.getAuthenticationOptions(mockUser);
    expect(options).toBeDefined();
    expect(options.challenge).toBeDefined();

    const storedAuthChallenge = await webauthnService.getChallenge(mockUser._id.toString(), 'auth_challenge');
    expect(storedAuthChallenge).toBe(options.challenge);
  });

  test('should reject verification when challenge is missing or expired', async () => {
    const fakeUserId = new mongoose.Types.ObjectId();
    const fakeUser = { _id: fakeUserId, passkeyCredentials: [] };

    await expect(
      webauthnService.verifyRegistration(fakeUser, {}, null)
    ).rejects.toThrow('Registration challenge expired or not found');
  });

  afterAll(async () => {
    const { redis } = require('../src/utils/redis');
    if (redis && typeof redis.disconnect === 'function') {
      redis.disconnect();
    }
  });
});
