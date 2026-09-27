/**
 * Refresh Token Family & Reuse Detection Service
 * Manages token family lineages in Redis to detect token reuse and execute "Sign Out Everywhere".
 */
const crypto = require("crypto");
const redis = require("../config/redis"); // Existing Redis client
const ComplianceLog = require("../models/ComplianceLog");

const REFRESH_FAMILY_TTL = 30 * 24 * 60 * 60; // 30 days

/**
 * Generate a secure random token ID / string.
 */
function generateTokenId() {
  return crypto.randomBytes(32).toString("hex");
}

/**
 * Create a new refresh token family for a user login session.
 */
async function createTokenFamily(userId, deviceFingerprint = "") {
  const familyId = `fam_${generateTokenId()}`;
  const tokenId = `tok_${generateTokenId()}`;

  const familyData = {
    userId: userId.toString(),
    currentTokenId: tokenId,
    deviceFingerprint,
    createdAt: new Date().toISOString(),
  };

  if (redis && redis.status === "ready") {
    await redis.set(
      `refresh:${familyId}`,
      JSON.stringify(familyData),
      "EX",
      REFRESH_FAMILY_TTL,
    );
    await redis.sadd(`sessions:${userId}`, familyId);
  }

  return { familyId, tokenId };
}

const GRACE_PERIOD_SECONDS = 30; // Recently-rotated tokens remain valid for 30s for concurrent requests

/**
 * Verify and rotate a refresh token.
 * Includes a 30-second Grace Period:
 * If a request provides previousTokenId rotated within 30s (e.g. concurrent React queries firing on token expiry),
 * it returns the already-rotated currentTokenId without treating it as an attack.
 * If token reuse is detected outside the grace window, NUKE the entire family lineage and force re-login.
 */
async function verifyAndRotateToken(familyId, tokenId, deviceFingerprint = "") {
  if (!redis || redis.status !== "ready") {
    // If Redis is offline, fallback to basic token generation
    const newTokenId = `tok_${generateTokenId()}`;
    return { status: "valid", newTokenId };
  }

  const familyJson = await redis.get(`refresh:${familyId}`);
  if (!familyJson) {
    return { status: "expired", message: "Session expired or invalid" };
  }

  const family = JSON.parse(familyJson);

  // 1. Exact match with current token: proceed with normal rotation
  if (family.currentTokenId === tokenId) {
    const newTokenId = `tok_${generateTokenId()}`;

    // Move current to previous and record rotation timestamp for grace window
    family.previousTokenId = family.currentTokenId;
    family.currentTokenId = newTokenId;
    family.rotatedAt = Date.now();

    await redis.set(
      `refresh:${familyId}`,
      JSON.stringify(family),
      "EX",
      REFRESH_FAMILY_TTL,
    );

    return {
      status: "valid",
      userId: family.userId,
      newTokenId,
    };
  }

  // 2. Grace period check: parallel request from the SAME legitimate client device
  // with recently rotated previousTokenId (e.g. concurrent React queries firing on access token expiry)
  const isSameDevice = !deviceFingerprint || !family.deviceFingerprint || family.deviceFingerprint === deviceFingerprint;
  if (
    family.previousTokenId === tokenId &&
    isSameDevice &&
    family.rotatedAt &&
    Date.now() - family.rotatedAt < GRACE_PERIOD_SECONDS * 1000
  ) {
    // Return existing current token without double-rotating or revoking
    return {
      status: "valid",
      userId: family.userId,
      newTokenId: family.currentTokenId,
    };
  }

  // 3. REUSE DETECTED: Someone presented an expired or invalid token outside the grace window
  console.warn(
    `[TokenReuseDetected] Token reuse on family ${familyId} for user ${family.userId}! Revoking all sessions.`,
  );

  // Nuke the compromised family and all user sessions
  await redis.del(`refresh:${familyId}`);
  await signOutEverywhere(family.userId);

  // Audit log security event
  ComplianceLog.create({
    action: "SECURITY_TOKEN_REUSE_DETECTED",
    performedBy: family.userId,
    targetUser: family.userId,
    details: {
      familyId,
      presentedTokenId: tokenId,
      expectedTokenId: family.currentTokenId,
      deviceFingerprint,
    },
    ipAddress: deviceFingerprint,
  }).catch((err) =>
    console.error("[TokenReuseLog] Error logging event:", err.message),
  );

  return {
    status: "reuse_detected",
    message:
      "Suspicious session activity detected. All active sessions have been revoked for your security.",
  };
}

/**
 * Revoke all session families for a user ("Sign Out Everywhere").
 */
async function signOutEverywhere(userId) {
  if (!redis || redis.status !== "ready") return 0;

  const familyIds = await redis.smembers(`sessions:${userId}`);
  if (familyIds && familyIds.length > 0) {
    const keys = familyIds.map((id) => `refresh:${id}`);
    await redis.del(...keys);
    await redis.del(`sessions:${userId}`);
  }

  return familyIds ? familyIds.length : 0;
}

async function revokeFamily(familyId, userId = null) {
  if (!redis || redis.status !== "ready" || !familyId) return false;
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
  generateTokenId,
};
