const request = require('supertest');
const express = require('express');
const cookieParser = require('cookie-parser');
const jwt = require('jsonwebtoken');
const twoFactorController = require('../src/controllers/twoFactor.controller');
const twoFactorService = require('../src/services/2fa.service');

// Mock User model & helpers for isolated integration testing
const mockUser = {
  _id: '64a1b2c3d4e5f6a7b8c9d0e1',
  email: 'security-tester@pulse.app',
  displayName: 'Security Tester',
  twoFactorEnabled: false,
  twoFactorTempSecret: null,
  twoFactorSecret: null,
  twoFactorBackupCodes: [],
  password: 'hashed-password-xyz',
  comparePassword: jest.fn(async (pwd) => pwd === 'CorrectPassword123!'),
  save: jest.fn(async function () {
    return this;
  }),
};

const makeQuery = (result) => {
  const p = Promise.resolve(result);
  p.select = jest.fn(() => p);
  return p;
};

// Mock dependencies
jest.mock('../src/models/User', () => ({
  findById: jest.fn(() => makeQuery(mockUser)),
  findOne: jest.fn(() => makeQuery(mockUser)),
}));

jest.mock('../src/utils/logAction', () => jest.fn(async () => {}));
jest.mock('../src/services/email.service', () => ({
  sendSecurityAlert: jest.fn(async () => ({ success: true })),
}));

describe('2FA Controller Integration Tests', () => {
  let app;
  const mockAuthMiddleware = (req, res, next) => {
    req.user = { _id: mockUser._id, email: mockUser.email };
    next();
  };

  beforeAll(() => {
    process.env.JWT_SECRET = 'test-jwt-secret-12345';
    process.env.JWT_ACCESS_SECRET = 'test-jwt-secret-12345';

    app = express();
    app.use(express.json());
    app.use(cookieParser());

    app.post('/api/auth/2fa/setup', mockAuthMiddleware, twoFactorController.setup2FA);
    app.post('/api/auth/2fa/verify-setup', mockAuthMiddleware, twoFactorController.verifySetup2FA);
    app.post('/api/auth/2fa/verify-login', twoFactorController.verify2FALogin);
    app.post('/api/auth/2fa/backup', mockAuthMiddleware, twoFactorController.regenerateBackupCodes);
    app.post('/api/auth/2fa/disable', mockAuthMiddleware, twoFactorController.disable2FA);
  });

  beforeEach(() => {
    mockUser.twoFactorEnabled = false;
    mockUser.twoFactorTempSecret = null;
    mockUser.twoFactorSecret = null;
    mockUser.twoFactorBackupCodes = [];
    jest.clearAllMocks();
  });

  it('1. Generates 2FA setup secret and QR code', async () => {
    const res = await request(app).post('/api/auth/2fa/setup');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.secret).toBeDefined();
    expect(res.body.qrCode.startsWith('data:image/png;base64,')).toBe(true);
    expect(mockUser.twoFactorTempSecret).toBe(res.body.secret);
  });

  it('2. Confirms 2FA setup with valid token and issues 10 backup recovery codes', async () => {
    // Initiate setup
    const setupRes = await request(app).post('/api/auth/2fa/setup');
    const secret = setupRes.body.secret;
    const token = twoFactorService.generateToken(secret);

    // Verify setup
    const verifyRes = await request(app)
      .post('/api/auth/2fa/verify-setup')
      .send({ token });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.success).toBe(true);
    expect(verifyRes.body.backupCodes).toHaveLength(10);
    expect(mockUser.twoFactorEnabled).toBe(true);
    expect(mockUser.twoFactorSecret).toBe(secret);
    expect(mockUser.twoFactorTempSecret).toBeNull();
  });

  it('3. Rejects 2FA verification with an invalid token', async () => {
    mockUser.twoFactorTempSecret = 'JBSWY3DPEHPK3PXP';

    const verifyRes = await request(app)
      .post('/api/auth/2fa/verify-setup')
      .send({ token: '000000' });

    expect(verifyRes.status).toBe(400);
    expect(verifyRes.body.success).toBe(false);
  });

  it('4. Successfully verifies 2FA on login using 6-digit TOTP code and tempToken', async () => {
    const secretObj = twoFactorService.generateSecret({ email: mockUser.email });
    mockUser.twoFactorEnabled = true;
    mockUser.twoFactorSecret = secretObj.base32;

    const tempToken = jwt.sign(
      { userId: mockUser._id, type: '2fa_pending' },
      process.env.JWT_SECRET,
      { expiresIn: '5m' }
    );

    const token = twoFactorService.generateToken(secretObj.base32);

    const res = await request(app)
      .post('/api/auth/2fa/verify-login')
      .send({ tempToken, code: token });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.user.twoFactorEnabled).toBe(true);
  });

  it('5. Successfully verifies 2FA on login using a single-use backup recovery code', async () => {
    mockUser.twoFactorEnabled = true;
    mockUser.twoFactorSecret = 'JBSWY3DPEHPK3PXP';

    const backupCodes = twoFactorService.generateBackupCodes(10);
    mockUser.twoFactorBackupCodes = backupCodes.map((c) => twoFactorService.hashBackupCode(c));

    const tempToken = jwt.sign(
      { userId: mockUser._id, type: '2fa_pending' },
      process.env.JWT_SECRET,
      { expiresIn: '5m' }
    );

    const firstCode = backupCodes[0];

    const res = await request(app)
      .post('/api/auth/2fa/verify-login')
      .send({ tempToken, code: firstCode, isBackupCode: true });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockUser.twoFactorBackupCodes).toHaveLength(9);
  });

  it('6. Regenerates backup codes upon valid password verification', async () => {
    mockUser.twoFactorEnabled = true;

    const res = await request(app)
      .post('/api/auth/2fa/backup')
      .send({ password: 'CorrectPassword123!' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.backupCodes).toHaveLength(10);
  });

  it('7. Disables 2FA with password confirmation', async () => {
    mockUser.twoFactorEnabled = true;
    mockUser.twoFactorSecret = 'JBSWY3DPEHPK3PXP';

    const res = await request(app)
      .post('/api/auth/2fa/disable')
      .send({ password: 'CorrectPassword123!' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockUser.twoFactorEnabled).toBe(false);
    expect(mockUser.twoFactorSecret).toBeNull();
  });
});
