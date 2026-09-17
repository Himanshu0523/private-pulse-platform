/**
 * Refresh Token Family & Reuse Detection Service
 * Manages token family lineages in Redis to detect token reuse and execute "Sign Out Everywhere".
 */
const crypto = require('crypto');
const redis = require('../config/redis'); // Existing Redis client
const ComplianceLog = require('../models/ComplianceLog');

const REFRESH_FAMILY_TTL = 30 * 24 * 60 * 60; // 30 days

/**
 * Generate a secure random token ID / string.
 */
function generateTokenId() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Create a new refresh token family for a user login session.
 */
async function createTokenFamily(userId, deviceFingerprint = '') {
  const familyId = `fam_${generateTokenId()}`;
  const tokenId = `tok_${generateTokenId()}`;

  const familyData = {
    userId: userId.toString(),
    currentTokenId: tokenId,
    deviceFingerprint,
    createdAt: new Date().toISOString()
  };

  if (redis && redis.status === 'ready') {
    await redis.set(`refresh:${familyId}`, JSON.stringify(familyData), 'EX', REFRESH_FAMILY_TTL);
    await redis.sadd(`sessions:${userId}`, familyId);
  }

  return { familyId, tokenId };
}

/**
 * Verify and rotate a refresh token.
 * If token reuse is detected (someone presents an old/stolen token ID),
 * NUKE the entire family lineage and force re-login on all sessions.
 */
async function verifyAndRotateToken(familyId, tokenId, deviceFingerprint = '') {
  if (!redis || redis.status !== 'ready') {
    // If Redis is offline, fallback to basic token generation
    const newTokenId = `tok_${generateTokenId()}`;
    return { status: 'valid', newTokenId };
  }

  const familyJson = await redis.get(`refresh:${familyId}`);
  if (!familyJson) {
    return { status: 'expired', message: 'Session expired or invalid' };
  }

  const family = JSON.parse(familyJson);

  // REUSE DETECTED: Someone presented an old/stolen token ID from the family
  if (family.currentTokenId !== tokenId) {
    console.warn(`[TokenReuseDetected] Token reuse on family ${familyId} for user ${family.userId}! Revoking all sessions.`);
    
    // Nuke the compromised family and all user sessions
    await redis.del(`refresh:${familyId}`);
    await signOutEverywhere(family.userId);

    // Audit log security event
    ComplianceLog.create({
      action: 'SECURITY_TOKEN_REUSE_DETECTED',
      performedBy: family.userId,
      targetUser: family.userId,
      details: { familyId, presentedTokenId: tokenId, expectedTokenId: family.currentTokenId, deviceFingerprint },
      ipAddress: deviceFingerprint
    }).catch(err => console.error('[TokenReuseLog] Error logging event:', err.message));

    return { status: 'reuse_detected', message: 'Suspicious session activity detected. All active sessions have been revoked for your security.' };
  }

  // Valid refresh: Rotate currentTokenId
  const newTokenId = `tok_${generateTokenId()}`;
  family.currentTokenId = newTokenId;

  await redis.set(`refresh:${familyId}`, JSON.stringify(family), 'EX', REFRESH_FAMILY_TTL);

  return {
    status: 'valid',
    userId: family.userId,
    newTokenId
  };
}

/**
 * Revoke all session families for a user ("Sign Out Everywhere").
 */
async function signOutEverywhere(userId) {
  if (!redis || redis.status !== 'ready') return 0;

  const familyIds = await redis.smembers(`sessions:${userId}`);
  if (familyIds && familyIds.length > 0) {
    const keys = familyIds.map(id => `refresh:${id}`);
    await redis.del(...keys);
    await redis.del(`sessions:${userId}`);
  }

  return familyIds ? familyIds.length : 0;
}

async function revokeFamily(familyId, userId = null) {
  if (!redis || redis.status !== 'ready' || !familyId) return false;
  await redis.del(`refresh:${familyId}`);
  if (userId) {
    await redis.srem(`sessions:${userId}`, familyId);
  }
  return true;
}

module.exports = {
  createTokenFamily,
  verifyAndRotateToken,
  revokeFamily,
  signOutEverywhere,
  generateTokenId
};
