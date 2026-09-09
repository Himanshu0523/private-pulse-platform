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
const redis = require('../config/redis');

const RP_NAME = 'Private Pulse Platform';
const RP_ID = process.env.RP_ID || 'localhost';
const EXPECTED_ORIGIN = process.env.CLIENT_URL || 'http://localhost:5173';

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
    excludeCredentials: userPasskeys.map(passkey => ({
      id: passkey.credentialID,
      transports: passkey.transports,
    })),
    authenticatorSelection: {
      residentKey: 'preferred',
      userVerification: 'preferred',
    },
  });

  // Store challenge in Redis with 5 minute TTL
  if (redis && redis.status === 'ready') {
    await redis.set(`webauthn:challenge:${user._id}`, options.challenge, 'EX', 300);
  }

  return options;
}

/**
 * Verify WebAuthn registration response payload from client browser.
 */
async function verifyRegistration(user, attestationResponse, expectedChallenge) {
  const verification = await verifyRegistrationResponse({
    response: attestationResponse,
    expectedChallenge,
    expectedOrigin: EXPECTED_ORIGIN,
    expectedRPID: RP_ID,
  });

  if (verification.verified && verification.registrationInfo) {
    const { credential } = verification.registrationInfo;
    const newPasskey = {
      credentialID: credential.id,
      credentialPublicKey: Buffer.from(credential.publicKey).toString('base64'),
      counter: credential.counter,
      transports: attestationResponse.response.transports || [],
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
    allowCredentials: userPasskeys.map(passkey => ({
      id: passkey.credentialID,
      transports: passkey.transports,
    })),
    userVerification: 'preferred',
  });

  if (user && redis && redis.status === 'ready') {
    await redis.set(`webauthn:auth_challenge:${user._id}`, options.challenge, 'EX', 300);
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

  const verification = await verifyAuthenticationResponse({
    response: authResponse,
    expectedChallenge,
    expectedOrigin: EXPECTED_ORIGIN,
    expectedRPID: RP_ID,
    credential: {
      id: passkey.credentialID,
      publicKey: Buffer.from(passkey.credentialPublicKey, 'base64'),
      counter: passkey.counter,
    },
  });

  if (verification.verified && verification.authenticationInfo) {
    // Update counter to detect cloned authenticators
    passkey.counter = verification.authenticationInfo.newCounter;
    await user.save();
    return { verified: true };
  }

  return { verified: false };
}

module.exports = {
  getRegistrationOptions,
  verifyRegistration,
  getAuthenticationOptions,
  verifyAuthentication,
};
