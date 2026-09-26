const request = require('supertest');
const express = require('express');
const emailVerificationController = require('../src/controllers/emailVerification.controller');
const authController = require('../src/controllers/auth.controller');
const emailService = require('../src/services/email.service');
const accountLock = require('../src/middleware/accountLock');
const { cleanupUnverifiedUsers } = require('../src/jobs/cleanupUnverifiedUsers.job');

// Mock User state
let mockUserRecord = {
  _id: '64a1b2c3d4e5f6a7b8c9d0e2',
  email: 'verify-tester@pulse.app',
  displayName: 'Verify Tester',
  isEmailVerified: false,
  emailVerificationToken: 'valid-32-byte-verification-token',
  emailVerificationExpires: new Date(Date.now() + 6 * 60 * 60 * 1000), // 6 hours in future
  password: 'HashedPassword123!',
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
  create: jest.fn(async (data) => ({
    ...mockUserRecord,
    ...data,
    save: jest.fn(async function () {
      return this;
    }),
  })),
  findOne: jest.fn((query) => {
    if (query?.emailVerificationToken) {
      if (query.emailVerificationToken === 'valid-32-byte-verification-token') {
        return makeQuery(mockUserRecord);
      }
      return makeQuery(null);
    }
    if (query?.email) {
      if (query.email === mockUserRecord.email) {
        return makeQuery(mockUserRecord);
      }
      if (query.email === 'already-verified@pulse.app') {
        return makeQuery({ ...mockUserRecord, email: query.email, isEmailVerified: true });
      }
      return makeQuery(null);
    }
    return makeQuery(mockUserRecord);
  }),
  deleteMany: jest.fn(async () => ({ deletedCount: 2 })),
}));

let mockRedisCounter = 0;
jest.mock('../src/utils/redis', () => ({
  redis: {
    incr: jest.fn(async () => {
      mockRedisCounter++;
      return mockRedisCounter;
    }),
    expire: jest.fn(async () => {}),
    ttl: jest.fn(async () => 1800),
    exists: jest.fn(async () => 0),
    del: jest.fn(async () => {}),
  },
}));

jest.mock('../src/utils/logAction', () => jest.fn(async () => {}));

jest.mock('../src/services/email.service', () => ({
  sendVerificationEmail: jest.fn(async () => ({ success: true })),
  sendLockoutAlert: jest.fn(async () => ({ success: true })),
}));

jest.mock('../src/services/breachCheck.service', () => ({
  isPasswordBreached: jest.fn().mockResolvedValue(false),
}));

describe('Email Verification & Lockout Alerts Test Suite', () => {
  let app;

  beforeAll(() => {
    process.env.JWT_SECRET = 'test-jwt-secret-verification';
    process.env.JWT_ACCESS_SECRET = 'test-jwt-secret-verification';

    app = express();
    app.use(express.json());

    // Mount test endpoints
    app.get('/api/auth/verify-email/:token', emailVerificationController.verifyEmail);
    app.post('/api/auth/resend-verification', emailVerificationController.resendVerification);
    app.post('/api/auth/register', authController.register);
    app.post('/api/auth/login', authController.login);
  });

  beforeEach(() => {
    mockRedisCounter = 0;
    jest.clearAllMocks();
    mockUserRecord.isEmailVerified = false;
    mockUserRecord.emailVerificationToken = 'valid-32-byte-verification-token';
    mockUserRecord.emailVerificationExpires = new Date(Date.now() + 6 * 60 * 60 * 1000);
  });

  describe('GET /api/auth/verify-email/:token', () => {
    it('should reject invalid or expired verification tokens', async () => {
      const res = await request(app).get('/api/auth/verify-email/non-existent-or-expired-token');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('TOKEN_INVALID_OR_EXPIRED');
    });

    it('should verify email successfully when a valid token is provided', async () => {
      const res = await request(app).get('/api/auth/verify-email/valid-32-byte-verification-token');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockUserRecord.isEmailVerified).toBe(true);
      expect(mockUserRecord.emailVerificationToken).toBeNull();
      expect(mockUserRecord.emailVerificationExpires).toBeNull();
      expect(mockUserRecord.save).toHaveBeenCalled();
    });
  });

  describe('POST /api/auth/resend-verification', () => {
    it('should return 400 if email is missing', async () => {
      const res = await request(app).post('/api/auth/resend-verification').send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should return generic success for non-existent email (anti-enumeration)', async () => {
      const res = await request(app)
        .post('/api/auth/resend-verification')
        .send({ email: 'ghost-user@pulse.app' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(emailService.sendVerificationEmail).not.toHaveBeenCalled();
    });

    it('should notify if user is already verified', async () => {
      const res = await request(app)
        .post('/api/auth/resend-verification')
        .send({ email: 'already-verified@pulse.app' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('already verified');
      expect(emailService.sendVerificationEmail).not.toHaveBeenCalled();
    });

    it('should generate new token and dispatch email for unverified user', async () => {
      const res = await request(app)
        .post('/api/auth/resend-verification')
        .send({ email: 'verify-tester@pulse.app' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(mockUserRecord.save).toHaveBeenCalled();
      expect(emailService.sendVerificationEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'verify-tester@pulse.app',
          displayName: 'Verify Tester',
          verificationUrl: expect.stringContaining('/verify-email/'),
        })
      );
    });

    it('should enforce rate limit after 3 requests per hour', async () => {
      mockRedisCounter = 3; // next incr will be 4
      const res = await request(app)
        .post('/api/auth/resend-verification')
        .send({ email: 'verify-tester@pulse.app' });

      expect(res.status).toBe(429);
      expect(res.body.code).toBe('RATE_LIMIT_EXCEEDED');
    });
  });

  describe('Registration & Login Email Verification Gate', () => {
    let savedEnv;

    beforeAll(() => {
      savedEnv = process.env.REQUIRE_EMAIL_VERIFICATION;
      process.env.REQUIRE_EMAIL_VERIFICATION = 'true';
    });

    afterAll(() => {
      process.env.REQUIRE_EMAIL_VERIFICATION = savedEnv;
    });

    it('should require email verification upon registration and send email', async () => {
      // FindOne will return null to indicate unique email
      const User = require('../src/models/User');
      User.findOne.mockReturnValueOnce(makeQuery(null));

      const res = await request(app).post('/api/auth/register').send({
        email: 'new-user@pulse.app',
        password: 'Password123!',
        displayName: 'New User',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.requiresEmailVerification).toBe(true);
      expect(emailService.sendVerificationEmail).toHaveBeenCalled();
    });

    it('should block sign-in with 403 when user is unverified', async () => {
      mockUserRecord.isEmailVerified = false;

      const res = await request(app).post('/api/auth/login').send({
        email: 'verify-tester@pulse.app',
        password: 'CorrectPassword123!',
      });

      expect(res.status).toBe(403);
      expect(res.body.code).toBe('EMAIL_NOT_VERIFIED');
      expect(res.body.email).toBe('verify-tester@pulse.app');
    });

    it('should trigger lockout email alert when account locks after 5 attempts', async () => {
      // Mock accountLock to simulate 5th failed attempt
      jest.spyOn(accountLock, 'incrementFailedAttempts').mockResolvedValueOnce({
        locked: true,
        attempts: 5,
        remainingAttempts: 0,
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'verify-tester@pulse.app',
        password: 'WrongPassword!',
      });

      expect(res.status).toBe(429);
      expect(emailService.sendLockoutAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          to: 'verify-tester@pulse.app',
          displayName: 'Verify Tester',
          remainingMinutes: 15,
        })
      );
    });
  });

  describe('Unverified Users Cleanup Job', () => {
    it('should purge unverified accounts older than 24 hours', async () => {
      const User = require('../src/models/User');
      await cleanupUnverifiedUsers();

      expect(User.deleteMany).toHaveBeenCalledWith(
        expect.objectContaining({
          isEmailVerified: false,
          createdAt: expect.objectContaining({
            $lt: expect.any(Date),
          }),
        })
      );
    });
  });
});
