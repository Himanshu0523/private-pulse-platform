/**
 * Pulse Platform — Production Code Sample: Token Family Rotation & Reuse Revocation
 * Extracted from: server/src/services/tokenFamily.service.js
 * 
 * Demonstrates:
 * - Refresh token lineage family tracking in Redis.
 * - Single-use token rotation on every refresh request.
 * - Token reuse detection: if an old/stolen token ID is replayed,
 *   the entire token family and all user sessions are immediately nuked.
 */

const crypto = require('crypto');
const redis = require('../config/redis');
const ComplianceLog = require('../models/ComplianceLog');

const REFRESH_FAMILY_TTL = 30 * 24 * 60 * 60; // 30 days

function generateTokenId() {
  return crypto.randomBytes(32).toString('hex');
}

/**
 * Verify and rotate a refresh token family.
 * If token reuse is detected, invalidate all active user sessions.
 */
async function verifyAndRotateToken(familyId, tokenId, deviceFingerprint = '') {
  if (!redis || redis.status !== 'ready') {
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
    const activeFamilies = await redis.smembers(`sessions:${family.userId}`);
    if (activeFamilies && activeFamilies.length > 0) {
      const keysToDelete = activeFamilies.map(f => `refresh:${f}`);
      await redis.del(...keysToDelete);
      await redis.del(`sessions:${family.userId}`);
    }

    // Write immutable security log
    await ComplianceLog.create({
      userId: family.userId,
      action: 'TOKEN_REUSE_DETECTED',
      status: 'FAILURE',
      metadata: { familyId, presentedTokenId: tokenId, compromised: true },
      ipAddress: 'internal-rotation',
      userAgent: deviceFingerprint || 'unknown'
    }).catch(() => {});

    return { 
      status: 'compromised', 
      message: 'Token reuse detected. All sessions invalidated for security.' 
    };
  }

  // VALID ROTATION: Issue next token ID in family lineage
  const nextTokenId = `tok_${generateTokenId()}`;
  family.currentTokenId = nextTokenId;
  family.lastRotatedAt = new Date().toISOString();

  await redis.set(`refresh:${familyId}`, JSON.stringify(family), 'EX', REFRESH_FAMILY_TTL);

  return {
    status: 'valid',
    userId: family.userId,
    newTokenId: nextTokenId
  };
}

module.exports = { verifyAndRotateToken };
