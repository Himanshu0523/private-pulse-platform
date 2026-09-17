const jwt = require('jsonwebtoken');
const jwtUtils = require('../../src/utils/jwt');
const tokenFamilyService = require('../../src/services/tokenFamily.service');

// Mock redis in-memory storage for token families if not running against real redis
const mockRedisMap = new Map();
const mockSetsMap = new Map();

jest.mock('../../src/config/redis', () => ({
  status: 'ready',
  get: jest.fn(async (key) => mockRedisMap.get(key) || null),
  set: jest.fn(async (key, val) => {
    mockRedisMap.set(key, val);
    return 'OK';
  }),
  del: jest.fn(async (...keys) => {
    let count = 0;
    for (const k of keys) {
      if (mockRedisMap.delete(k)) count++;
      if (mockSetsMap.delete(k)) count++;
    }
    return count;
  }),
  sadd: jest.fn(async (key, val) => {
    if (!mockSetsMap.has(key)) mockSetsMap.set(key, new Set());
    mockSetsMap.get(key).add(val);
    return 1;
  }),
  smembers: jest.fn(async (key) => {
    if (!mockSetsMap.has(key)) return [];
    return Array.from(mockSetsMap.get(key));
  }),
  srem: jest.fn(async (key, val) => {
    if (!mockSetsMap.has(key)) return 0;
    return mockSetsMap.get(key).delete(val) ? 1 : 0;
  }),
}));

jest.mock('../../src/models/ComplianceLog', () => ({
  create: jest.fn().mockResolvedValue({}),
}));

describe('Phase 2.1: Authentication Security & Token Family Proofs', () => {
  const userId = '507f1f77bcf86cd799439011';
  const fingerprint = 'device_fp_hash_123';

  beforeEach(() => {
    mockRedisMap.clear();
    mockSetsMap.clear();
  });

  describe('Token Family Lifecycle & Reuse Detection', () => {
    it('executes full lifecycle: Login → Access Token → Refresh → Rotation → Reuse Detection', async () => {
      // 1. Login / Register: create token family
      const { familyId, tokenId: token1 } = await tokenFamilyService.createTokenFamily(userId, fingerprint);
      expect(familyId).toMatch(/^fam_/);
      expect(token1).toMatch(/^tok_/);

      // Access token issue
      const accessToken = jwtUtils.createAccessToken(userId);
      const decodedAccess = jwtUtils.verifyAccessToken(accessToken);
      expect(decodedAccess.id).toBe(userId);
      expect(decodedAccess.iss).toBe(jwtUtils.JWT_ISSUER);
      expect(decodedAccess.aud).toBe(jwtUtils.JWT_AUDIENCE);

      // 2. First Refresh & Rotation
      const rotate1 = await tokenFamilyService.verifyAndRotateToken(familyId, token1, fingerprint);
      expect(rotate1.status).toBe('valid');
      expect(rotate1.userId).toBe(userId);
      expect(rotate1.newTokenId).toBeDefined();
      expect(rotate1.newTokenId).not.toBe(token1);
      const token2 = rotate1.newTokenId;

      // 3. Second Refresh & Rotation
      const rotate2 = await tokenFamilyService.verifyAndRotateToken(familyId, token2, fingerprint);
      expect(rotate2.status).toBe('valid');
      expect(rotate2.newTokenId).not.toBe(token2);
      const token3 = rotate2.newTokenId;

      // 4. Attack: REUSE OLD REFRESH TOKEN (token1 presented again)
      const reuseAttack1 = await tokenFamilyService.verifyAndRotateToken(familyId, token1, fingerprint);
      expect(reuseAttack1.status).toBe('reuse_detected');
      expect(reuseAttack1.message).toContain('Suspicious session activity detected');

      // 5. Verify the entire token family was revoked and purged
      const familyCheck = await tokenFamilyService.verifyAndRotateToken(familyId, token3, fingerprint);
      expect(familyCheck.status).toBe('expired');

      // 6. Verify all user sessions were wiped
      const userSessions = await mockSetsMap.get(`sessions:${userId}`);
      expect(userSessions ? userSessions.size : 0).toBe(0);
    });

    it('stolen refresh token: attacker presents previously rotated token, immediately nuking victim sessions', async () => {
      const { familyId, tokenId: tokenA } = await tokenFamilyService.createTokenFamily(userId, 'victim_device');
      
      // Victim refreshes token (normal use)
      const refreshResult = await tokenFamilyService.verifyAndRotateToken(familyId, tokenA, 'victim_device');
      const tokenB = refreshResult.newTokenId;

      // Attacker intercepts tokenA and tries to use it
      const attack = await tokenFamilyService.verifyAndRotateToken(familyId, tokenA, 'attacker_device');
      expect(attack.status).toBe('reuse_detected');

      // Now victim's tokenB is also revoked for safety
      const victimSubsequentUse = await tokenFamilyService.verifyAndRotateToken(familyId, tokenB, 'victim_device');
      expect(victimSubsequentUse.status).toBe('expired');
    });

    it('revoked session: signOutEverywhere invalidates all token families for user', async () => {
      // User logs in on two devices
      const session1 = await tokenFamilyService.createTokenFamily(userId, 'laptop');
      const session2 = await tokenFamilyService.createTokenFamily(userId, 'phone');

      // Sign out everywhere executed
      const revokedCount = await tokenFamilyService.signOutEverywhere(userId);
      expect(revokedCount).toBe(2);

      // Both sessions fail verification
      const check1 = await tokenFamilyService.verifyAndRotateToken(session1.familyId, session1.tokenId);
      const check2 = await tokenFamilyService.verifyAndRotateToken(session2.familyId, session2.tokenId);
      expect(check1.status).toBe('expired');
      expect(check2.status).toBe('expired');
    });
  });

  describe('JWT Attack Vectors & Edge Cases', () => {
    it('rejects expired access token', () => {
      const secret = process.env.JWT_ACCESS_SECRET || 'pulse-jwt-secret-key';
      const expiredToken = jwt.sign(
        { id: userId },
        secret,
        {
          expiresIn: '-1s',
          issuer: jwtUtils.JWT_ISSUER,
          audience: jwtUtils.JWT_AUDIENCE,
          algorithm: 'HS256'
        }
      );

      expect(() => jwtUtils.verifyAccessToken(expiredToken)).toThrow(jwt.TokenExpiredError);
    });

    it('rejects malformed JWT string', () => {
      expect(() => jwtUtils.verifyAccessToken('invalid.token.payload')).toThrow(jwt.JsonWebTokenError);
      expect(() => jwtUtils.verifyAccessToken('')).toThrow('Invalid token format');
      expect(() => jwtUtils.verifyAccessToken(null)).toThrow('Invalid token format');
    });

    it('rejects JWT with wrong issuer', () => {
      const secret = process.env.JWT_ACCESS_SECRET || 'pulse-jwt-secret-key';
      const wrongIssuerToken = jwt.sign(
        { id: userId },
        secret,
        {
          expiresIn: '15m',
          issuer: 'rogue-issuer',
          audience: jwtUtils.JWT_AUDIENCE,
          algorithm: 'HS256'
        }
      );

      expect(() => jwtUtils.verifyAccessToken(wrongIssuerToken)).toThrow(/jwt issuer invalid/i);
    });

    it('rejects JWT with wrong audience', () => {
      const secret = process.env.JWT_ACCESS_SECRET || 'pulse-jwt-secret-key';
      const wrongAudToken = jwt.sign(
        { id: userId },
        secret,
        {
          expiresIn: '15m',
          issuer: jwtUtils.JWT_ISSUER,
          audience: 'wrong-service-api',
          algorithm: 'HS256'
        }
      );

      expect(() => jwtUtils.verifyAccessToken(wrongAudToken)).toThrow(/jwt audience invalid/i);
    });

    it('rejects algorithm confusion attack (alg: none or unsupported algorithms)', () => {
      // Unsigned token with algorithm 'none'
      const unsignedNoneToken = jwt.sign(
        { id: userId, iss: jwtUtils.JWT_ISSUER, aud: jwtUtils.JWT_AUDIENCE },
        '',
        { algorithm: 'none' }
      );

      expect(() => jwtUtils.verifyAccessToken(unsignedNoneToken)).toThrow();
    });

    it('rejects tokens with missing required claims (e.g. missing id)', () => {
      const secret = process.env.JWT_ACCESS_SECRET || 'pulse-jwt-secret-key';
      const missingClaimsToken = jwt.sign(
        { role: 'admin' }, // No 'id' claim
        secret,
        {
          expiresIn: '15m',
          issuer: jwtUtils.JWT_ISSUER,
          audience: jwtUtils.JWT_AUDIENCE,
          algorithm: 'HS256'
        }
      );

      expect(() => jwtUtils.verifyAccessToken(missingClaimsToken)).toThrow('Token is missing required subject claim');
    });
  });
});
