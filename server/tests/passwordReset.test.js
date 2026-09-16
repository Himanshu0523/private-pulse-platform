const request = require('supertest');
const express = require('express');
const cookieParser = require('cookie-parser');
const authController = require('../src/controllers/auth.controller');

// Mock User object
const mockUser = {
  _id: '64a1b2c3d4e5f6a7b8c9d0e1',
  email: 'reset-tester@pulse.app',
  displayName: 'Reset Tester',
  password: 'oldHashedPassword123!',
  passwordResetToken: null,
  passwordResetExpires: null,
  refreshTokens: [{ token: 'family:token1', expiresAt: new Date(Date.now() + 86400000) }],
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
  findOne: jest.fn((query) => {
    if (query.email === mockUser.email) return makeQuery(mockUser);
    if (
      query.passwordResetToken === 'valid-reset-token-123' &&
      query.passwordResetExpires &&
      query.passwordResetExpires.$gt
    ) {
      return makeQuery(mockUser);
    }
    return makeQuery(null);
  }),
  findById: jest.fn(() => makeQuery(mockUser)),
  findByIdAndUpdate: jest.fn(async () => mockUser),
}));

jest.mock('../src/utils/logAction', () => jest.fn(async () => {}));
jest.mock('../src/services/email.service', () => ({
  sendPasswordResetEmail: jest.fn(async () => ({ success: true })),
  sendSecurityAlert: jest.fn(async () => ({ success: true })),
}));
jest.mock('../src/services/tokenFamily.service', () => ({
  signOutEverywhere: jest.fn(async () => 1),
}));
jest.mock('../src/services/breachCheck.service', () => ({
  isPasswordBreached: jest.fn(async (pwd) => pwd === 'breachedP@ss123'),
}));

describe('Password Reset Pipeline Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = express();
    app.use(express.json());
    app.use(cookieParser());

    app.post('/api/auth/forgot-password', authController.forgotPassword);
    app.post('/api/auth/reset-password', authController.resetPassword);
  });

  beforeEach(() => {
    mockUser.passwordResetToken = null;
    mockUser.passwordResetExpires = null;
    jest.clearAllMocks();
  });

  it('1. Returns success message on forgotPassword for non-existent email (anti-enumeration)', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nonexistent@pulse.app' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toContain('If an account exists');
  });

  it('2. Generates reset token and dispatches email on forgotPassword for valid email', async () => {
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'reset-tester@pulse.app' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockUser.passwordResetToken).toBeDefined();
    expect(mockUser.passwordResetExpires).toBeDefined();
    expect(mockUser.save).toHaveBeenCalled();
  });

  it('3. Rejects resetPassword with breached password', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'valid-reset-token-123', password: 'breachedP@ss123' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('public security breaches');
  });

  it('4. Rejects resetPassword with invalid/expired token', async () => {
    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'invalid-or-expired-token', password: 'NewSecurePassword123!' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain('invalid or has expired');
  });

  it('5. Successfully resets password, clears tokens, and invalidates sessions', async () => {
    mockUser.passwordResetToken = 'valid-reset-token-123';
    mockUser.passwordResetExpires = new Date(Date.now() + 3600000);

    const res = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: 'valid-reset-token-123', password: 'NewSecurePassword123!' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(mockUser.password).toBe('NewSecurePassword123!');
    expect(mockUser.passwordResetToken).toBeNull();
    expect(mockUser.passwordResetExpires).toBeNull();
    expect(mockUser.refreshTokens).toEqual([]);
  });
});
