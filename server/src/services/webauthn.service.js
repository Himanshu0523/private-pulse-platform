/**
 * WebAuthn / Passkey Authentication Service
 * Uses @simplewebauthn/server to generate challenges and verify WebAuthn passkey registration/authentication.
 */
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const { redis } = require('../utils/redis');

const RP_NAME = 'Private Pulse Platform';
const RP_ID = process.env.RP_ID || 'localhost';

// Maintain in-memory fallback for challenge cache
const memoryChallengeStore = new Map();

function storeChallengeInMemory(key, challenge) {
  memoryChallengeStore.set(key, {
    challenge,
    expiresAt: Date.now() + 5 * 60 * 1000,
  });
}

function getChallengeFromMemory(key) {
  const entry = memoryChallengeStore.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    memoryChallengeStore.delete(key);
    return null;
  }
  return entry.challenge;
}

function getExpectedOrigins() {
  const origins = new Set([
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
  ]);
  if (process.env.CLIENT_URL) {
    origins.add(process.env.CLIENT_URL.trim().replace(/\/+$/, ''));
  }
  return Array.from(origins);
}

/**
 * Save challenge to Redis with in-memory TTL fallback.
 */
async function saveChallenge(userId, type, challenge) {
  const redisKey = `webauthn:${type}:${userId}`;
  storeChallengeInMemory(redisKey, challenge);
  try {
    if (redis && typeof redis.set === 'function') {
      await redis.set(redisKey, challenge, 'EX', 300);
    }
  } catch (err) {
    console.warn(`[WebAuthn] Redis saveChallenge error for ${redisKey}:`, err.message);
  }
}

/**
 * Retrieve challenge from Redis or in-memory fallback.
 */
async function getChallenge(userId, type) {
  const redisKey = `webauthn:${type}:${userId}`;
  try {
    if (redis && typeof redis.get === 'function') {
      const val = await redis.get(redisKey);
      if (val) return val;
    }
  } catch (err) {
    console.warn(`[WebAuthn] Redis getChallenge error for ${redisKey}:`, err.message);
  }
  return getChallengeFromMemory(redisKey);
}

/**
 * Generate WebAuthn passkey registration options.
 */
async function getRegistrationOptions(user) {
  const userPasskeys = user.passkeyCredentials || [];

  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: RP_ID,
    userID: Buffer.from(user._id.toString()),
    userName: user.email,
    userDisplayName: user.displayName || user.email,
    attestationType: 'none',
    excludeCredentials: userPasskeys.map((passkey) => ({
      id: passkey.credentialID,
      transports: passkey.transports,
    })),
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
    },
  });

  await saveChallenge(user._id.toString(), 'challenge', options.challenge);
  return options;
}

/**
 * Verify WebAuthn registration response payload from client browser.
 */
async function verifyRegistration(user, attestationResponse, expectedChallenge) {
  const challenge = expectedChallenge || (await getChallenge(user._id.toString(), 'challenge'));

  if (!challenge) {
    throw new Error('Registration challenge expired or not found. Please try again.');
  }

  const verification = await verifyRegistrationResponse({
    response: attestationResponse,
    expectedChallenge: challenge,
    expectedOrigin: getExpectedOrigins(),
    expectedRPID: RP_ID,
  });

  if (verification.verified && verification.registrationInfo) {
    const { credential } = verification.registrationInfo;
    const newPasskey = {
      credentialID: credential.id,
      credentialPublicKey: Buffer.from(credential.publicKey).toString('base64'),
      counter: credential.counter,
      transports: attestationResponse.response?.transports || [],
      createdAt: new Date(),
    };

    return { verified: true, passkey: newPasskey };
  }

  return { verified: false };
}

/**
 * Generate WebAuthn authentication options for passkey login.
 */
async function getAuthenticationOptions(user) {
  const userPasskeys = user?.passkeyCredentials || [];

  const options = await generateAuthenticationOptions({
    rpID: RP_ID,
    allowCredentials: userPasskeys.map((passkey) => ({
      id: passkey.credentialID,
      transports: passkey.transports,
    })),
    userVerification: 'preferred',
  });

  if (user) {
    await saveChallenge(user._id.toString(), 'auth_challenge', options.challenge);
  }

  return options;
}

/**
 * Verify WebAuthn authentication response payload during passkey login.
 */
async function verifyAuthentication(user, authResponse, expectedChallenge) {
  const passkey = user.passkeyCredentials.find(
    (pk) => pk.credentialID === authResponse.id
  );

  if (!passkey) {
    throw new Error('Passkey credential not registered for user');
  }

  const challenge = expectedChallenge || (await getChallenge(user._id.toString(), 'auth_challenge'));

  if (!challenge) {
    throw new Error('Authentication challenge expired or not found. Please try again.');
  }

  const verification = await verifyAuthenticationResponse({
    response: authResponse,
    expectedChallenge: challenge,
    expectedOrigin: getExpectedOrigins(),
    expectedRPID: RP_ID,
    credential: {
      id: passkey.credentialID,
      publicKey: Buffer.from(passkey.credentialPublicKey, 'base64'),
      counter: passkey.counter,
    },
  });

  if (verification.verified && verification.authenticationInfo) {
    passkey.counter = verification.authenticationInfo.newCounter;
    await user.save();
    return { verified: true };
  }

  return { verified: false };
}

module.exports = {
  saveChallenge,
  getChallenge,
  getRegistrationOptions,
  verifyRegistration,
  getAuthenticationOptions,
  verifyAuthentication,
};
