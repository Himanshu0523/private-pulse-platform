/**
 * Phase 6 — Email Bridge Integration Tests
 *
 * Tests: ChannelEmailAddress model, EmailBridgeService, EmailValidationService,
 *        EmailAdapter, and the inbound email webhook controller.
 */

// ─── Mocks 
const mockConversationFindById = jest.fn();
const mockChannelEmailCreate = jest.fn();
const mockChannelEmailFindOne = jest.fn();
const mockChannelEmailFindOneAndUpdate = jest.fn();
const mockIntegrationCatalogFindOne = jest.fn();
const mockWorkspaceIntegrationFindOne = jest.fn();
const mockPipelineIngest = jest.fn();

jest.mock('../src/models/Conversation', () => ({
  findById: mockConversationFindById,
}));

jest.mock('../src/models/ChannelEmailAddress', () => {
  const mock = jest.fn().mockImplementation((data) => ({
    ...data,
    save: jest.fn().mockResolvedValue(data),
  }));
  mock.create = mockChannelEmailCreate;
  mock.findOne = mockChannelEmailFindOne;
  mock.findOneAndUpdate = mockChannelEmailFindOneAndUpdate;
  return mock;
});

jest.mock('../src/models/IntegrationCatalog', () => ({
  findOne: mockIntegrationCatalogFindOne,
}));

jest.mock('../src/models/WorkspaceIntegration', () => ({
  findOne: mockWorkspaceIntegrationFindOne,
}));

jest.mock('sanitize-html', () => {
  const sanitize = jest.fn((html, options) => {
    if (!html) return '';
    return html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/onerror\s*=\s*['"]?[^'">\s]+/gi, '');
  });
  sanitize.defaults = {
    allowedTags: ['p', 'b', 'i', 'em', 'strong', 'a'],
    allowedAttributes: { a: ['href'] },
  };
  return sanitize;
});
jest.mock('../src/services/integrationPipeline.service', () => ({
  ingestWebhook: mockPipelineIngest,
}));

// ─── Load real (non-mocked) modules 
const EmailAdapter = require('../src/integrations/email/EmailAdapter');
const emailValidationService = require('../src/services/emailValidation.service');

// ─── Tests 

describe('Phase 6 — Email Bridge', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ────────────────────────────────────
  // 1. ChannelEmailAddress — address generation
  // ────────────────────────────────────
  describe('ChannelEmailAddress — address generation', () => {
    test('generates deterministic email address from channel ID', () => {
      const emailBridgeService = require('../src/services/emailBridge.service');
      const channelId = '507f1f77bcf86cd799439011';

      const addr1 = emailBridgeService.generateEmailAddress(channelId);
      const addr2 = emailBridgeService.generateEmailAddress(channelId);

      expect(addr1).toBe(addr2); // Deterministic
      expect(addr1).toMatch(/^ch-[a-f0-9]{8}@/); // Format: ch-<hash>@domain
      expect(addr1).toContain('@'); // Contains domain
    });

    test('generates different addresses for different channels', () => {
      const emailBridgeService = require('../src/services/emailBridge.service');

      const addr1 = emailBridgeService.generateEmailAddress('507f1f77bcf86cd799439011');
      const addr2 = emailBridgeService.generateEmailAddress('507f1f77bcf86cd799439022');

      expect(addr1).not.toBe(addr2);
    });
  });

  // ────────────────────────────────────
  // 2. EmailBridgeService — activate / deactivate
  // ────────────────────────────────────
  describe('EmailBridgeService — activate/deactivate', () => {
    test('activates channel and creates email address record', async () => {
      const emailBridgeService = require('../src/services/emailBridge.service');
      const channelId = '507f1f77bcf86cd799439011';
      const workspaceId = '607f1f77bcf86cd799439099';
      const userId = '707f1f77bcf86cd799439088';

      mockConversationFindById.mockResolvedValue({ _id: channelId });
      mockChannelEmailFindOne.mockResolvedValue(null); // Not yet activated
      mockChannelEmailCreate.mockResolvedValue({
        channelId,
        workspaceId,
        emailAddress: emailBridgeService.generateEmailAddress(channelId),
        isActive: true,
      });

      const result = await emailBridgeService.activateChannel(channelId, workspaceId, userId);

      expect(result.isActive).toBe(true);
      expect(result.emailAddress).toMatch(/^ch-[a-f0-9]{8}@/);
      expect(mockChannelEmailCreate).toHaveBeenCalledTimes(1);
    });

    test('deactivates channel email bridge', async () => {
      const emailBridgeService = require('../src/services/emailBridge.service');
      const channelId = '507f1f77bcf86cd799439011';

      mockChannelEmailFindOneAndUpdate.mockResolvedValue({
        channelId,
        isActive: false,
      });

      const result = await emailBridgeService.deactivateChannel(channelId);

      expect(result.isActive).toBe(false);
      expect(mockChannelEmailFindOneAndUpdate).toHaveBeenCalledWith(
        { channelId },
        { $set: { isActive: false } },
        { returnDocument: 'after' }
      );
    });
  });

  // ────────────────────────────────────
  // 3. EmailValidationService — SPF / DKIM / spam
  // ────────────────────────────────────
  describe('EmailValidationService', () => {
    test('rejects emails with SPF fail', () => {
      const result = emailValidationService.validateInboundEmail({
        SPF: 'fail',
        dkim: '{@example.com : pass}',
        spam_score: '0.5',
        text: 'Test email',
      });

      expect(result.isValid).toBe(false);
      expect(result.rejectionReasons).toContain('SPF verification failed');
    });

    test('rejects emails exceeding spam score threshold', () => {
      const result = emailValidationService.validateInboundEmail(
        {
          SPF: 'pass',
          dkim: '{@example.com : pass}',
          spam_score: '8.5',
          text: 'Buy cheap pills now!!!',
        },
        { spamScoreThreshold: 5.0 }
      );

      expect(result.isValid).toBe(false);
      expect(result.rejectionReasons[0]).toContain('Spam score');
    });

    test('passes valid emails', () => {
      const result = emailValidationService.validateInboundEmail({
        SPF: 'pass',
        dkim: '{@example.com : pass}',
        spam_score: '0.5',
        html: '<p>Hello team</p>',
        text: 'Hello team',
      });

      expect(result.isValid).toBe(true);
      expect(result.rejectionReasons).toHaveLength(0);
      expect(result.sanitizedHtml).toContain('Hello team');
    });

    test('sanitizes HTML content (strips scripts)', () => {
      const result = emailValidationService.validateInboundEmail({
        SPF: 'pass',
        dkim: 'pass',
        spam_score: '0',
        html: '<p>Safe</p><script>alert("xss")</script><img src=x onerror=alert(1)>',
        text: 'Safe',
      });

      expect(result.isValid).toBe(true);
      expect(result.sanitizedHtml).not.toContain('<script>');
      expect(result.sanitizedHtml).not.toContain('onerror');
      expect(result.sanitizedHtml).toContain('Safe');
    });
  });

  // ────────────────────────────────────
  // 4. EmailBridgeService — sender policy
  // ────────────────────────────────────
  describe('EmailBridgeService — sender policy', () => {
    test('respects sender domain allowlist', () => {
      const emailBridgeService = require('../src/services/emailBridge.service');
      const channelEmail = {
        policy: {
          allowedSenderDomains: ['trusted.com', 'partner.org'],
          blockedSenderDomains: [],
        },
      };

      const allowed = emailBridgeService.validateSenderPolicy(channelEmail, 'trusted.com');
      expect(allowed.allowed).toBe(true);

      const blocked = emailBridgeService.validateSenderPolicy(channelEmail, 'random.com');
      expect(blocked.allowed).toBe(false);
      expect(blocked.reason).toContain('not in the allowlist');
    });

    test('respects sender domain blocklist (takes precedence)', () => {
      const emailBridgeService = require('../src/services/emailBridge.service');
      const channelEmail = {
        policy: {
          allowedSenderDomains: [],
          blockedSenderDomains: ['spam.com', 'malicious.org'],
        },
      };

      const blocked = emailBridgeService.validateSenderPolicy(channelEmail, 'spam.com');
      expect(blocked.allowed).toBe(false);
      expect(blocked.reason).toContain('blocklisted');

      const allowed = emailBridgeService.validateSenderPolicy(channelEmail, 'legit.com');
      expect(allowed.allowed).toBe(true);
    });
  });

  // ────────────────────────────────────
  // 5. EmailAdapter — normalizeEvent
  // ────────────────────────────────────
  describe('EmailAdapter — normalizeEvent', () => {
    test('normalizes inbound email to NormalizedEvent shape', () => {
      const event = EmailAdapter.normalizeEvent(
        {
          from: '"Alice Smith" <alice@example.com>',
          to: 'ch-abc12345@pulse-mail.app',
          subject: 'Bug Report: Login Issue',
          sanitizedText: 'The login page is broken on Safari.',
          sanitizedHtml: '<p>The login page is broken on Safari.</p>',
          messageId: 'test-msg-001@example.com',
          spfResult: 'pass',
          dkimResult: 'pass',
          spamScore: 0.5,
          attachments: '2',
          receivedAt: '2026-09-09T14:00:00Z',
        },
        'email.received'
      );

      expect(event.source).toBe('email');
      expect(event.eventType).toBe('email.received');
      expect(event.title).toBe('Bug Report: Login Issue');
      expect(event.description).toContain('login page is broken');
      expect(event.actor.username).toBe('Alice Smith');
      expect(event.actor.avatarUrl).toContain('gravatar.com');
      expect(event.actor.profileUrl).toBe('mailto:alice@example.com');
      expect(event.emailMeta.from).toBe('alice@example.com');
      expect(event.emailMeta.attachmentCount).toBe(2);
      expect(event.emailMeta.spfResult).toBe('pass');
      expect(event.emailMeta.dkimResult).toBe('pass');
      expect(event.resource.type).toBe('email');
    });
  });

  // ────────────────────────────────────
  // 6. Inbound Controller — integration test
  // ────────────────────────────────────
  describe('Inbound Email Controller', () => {
    test('routes valid email to correct channel', async () => {
      const emailBridgeService = require('../src/services/emailBridge.service');
      const controller = require('../src/controllers/emailWebhook.controller');

      const channelId = '507f1f77bcf86cd799439011';
      const workspaceId = '607f1f77bcf86cd799439099';

      // Mock resolveChannel to return a valid channel
      jest.spyOn(emailBridgeService, 'resolveChannel').mockResolvedValue({
        channelId,
        workspaceId,
        emailAddress: 'ch-test1234@pulse-mail.app',
        isActive: true,
        policy: {
          allowedSenderDomains: [],
          blockedSenderDomains: [],
          maxEmailSizeBytes: 10 * 1024 * 1024,
          spamScoreThreshold: 5.0,
        },
      });
      jest.spyOn(emailBridgeService, 'validateSenderPolicy').mockReturnValue({ allowed: true });
      jest.spyOn(emailBridgeService, 'incrementStats').mockResolvedValue();

      mockIntegrationCatalogFindOne.mockResolvedValue(null);
      mockPipelineIngest.mockResolvedValue({ jobId: 'email-job-1', eventType: 'email.received' });

      const req = {
        body: {
          to: 'ch-test1234@pulse-mail.app',
          from: '"Bob" <bob@trusted.com>',
          subject: 'Test Subject',
          text: 'Test body',
          html: '<p>Test body</p>',
          envelope: JSON.stringify({ to: ['ch-test1234@pulse-mail.app'], from: 'bob@trusted.com' }),
          SPF: 'pass',
          dkim: 'pass',
          spam_score: '0.1',
          attachments: '0',
        },
        headers: {},
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await controller.handleInboundEmail(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ received: true });
      expect(mockPipelineIngest).toHaveBeenCalledWith(
        expect.objectContaining({ provider: 'email' })
      );

      // Cleanup
      emailBridgeService.resolveChannel.mockRestore();
      emailBridgeService.validateSenderPolicy.mockRestore();
      emailBridgeService.incrementStats.mockRestore();
    });

    test('silently drops email for unknown recipient', async () => {
      const emailBridgeService = require('../src/services/emailBridge.service');
      const controller = require('../src/controllers/emailWebhook.controller');

      jest.spyOn(emailBridgeService, 'resolveChannel').mockResolvedValue(null);

      const req = {
        body: {
          to: 'unknown@pulse-mail.app',
          from: 'sender@example.com',
          subject: 'Hello',
          text: 'Body',
          envelope: JSON.stringify({ to: ['unknown@pulse-mail.app'], from: 'sender@example.com' }),
          SPF: 'pass',
          dkim: 'pass',
          spam_score: '0',
        },
        headers: {},
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await controller.handleInboundEmail(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(mockPipelineIngest).not.toHaveBeenCalled();

      emailBridgeService.resolveChannel.mockRestore();
    });
  });
});
