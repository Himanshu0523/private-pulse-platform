/**
 * @file githubWebhook.test.js
 * Integration tests for GitHub webhook signature verification middleware.
 */
const crypto = require('crypto');
const { verifyGitHubSignature } = require('../src/middleware/githubAuth.middleware');

// Mock dependencies
jest.mock('../src/models/WorkspaceIntegration', () => ({
  findOne: jest.fn(),
}));
jest.mock('../src/models/AuditLog', () => ({
  create: jest.fn().mockResolvedValue({}),
}));

const WorkspaceIntegration = require('../src/models/WorkspaceIntegration');

function buildRequest(body, secret, overrideSig) {
  const rawBody = Buffer.from(JSON.stringify(body));
  const sig = overrideSig
    || 'sha256=' + crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return {
    headers: {
      'x-hub-signature-256': sig,
      'x-github-delivery': 'delivery-' + Date.now(),
      'x-github-event': 'pull_request',
      'user-agent': 'GitHub-Hookshot/test',
    },
    params: {},
    body,
    rawBody,
    ip: '127.0.0.1',
  };
}

describe('verifyGitHubSignature middleware', () => {
  let mockRes;

  beforeEach(() => {
    jest.clearAllMocks();
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
  });

  it('should call next() when signature is valid', async () => {
    const secret = 'correct-secret';
    const body = { action: 'opened', installation: { id: '12345' } };

    WorkspaceIntegration.findOne.mockResolvedValue({
      _id: 'wi-001',
      configuration: { webhookSecret: secret },
      workspaceId: 'ws-001',
      status: 'ACTIVE',
    });

    const req = buildRequest(body, secret);
    const next = jest.fn();
    await verifyGitHubSignature(req, mockRes, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(req.workspaceIntegration).toBeDefined();
    expect(mockRes.status).not.toHaveBeenCalled();
  });

  it('should return 401 for missing signature header', async () => {
    const req = {
      headers: { 'x-github-delivery': 'del-001', 'x-github-event': 'push' },
      body: {},
      ip: '127.0.0.1',
    };
    const next = jest.fn();
    await verifyGitHubSignature(req, mockRes, next);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 401 for invalid signature', async () => {
    const body = { installation: { id: '12345' } };
    WorkspaceIntegration.findOne.mockResolvedValue({
      _id: 'wi-001',
      configuration: { webhookSecret: 'real-secret' },
      status: 'ACTIVE',
    });

    const req = buildRequest(body, 'real-secret', 'sha256=wrongsignature');
    const next = jest.fn();
    await verifyGitHubSignature(req, mockRes, next);

    expect(mockRes.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 404 when no workspace integration found', async () => {
    WorkspaceIntegration.findOne.mockResolvedValue(null);

    const body = { installation: { id: '99999' }, repository: { id: 0, full_name: 'unknown/repo' } };
    const req = buildRequest(body, 'any');
    const next = jest.fn();
    await verifyGitHubSignature(req, mockRes, next);

    expect(mockRes.status).toHaveBeenCalledWith(404);
    expect(next).not.toHaveBeenCalled();
  });

  it('should return 400 when x-github-delivery header is missing', async () => {
    const req = {
      headers: {
        'x-hub-signature-256': 'sha256=abc',
        'x-github-event': 'push',
      },
      body: {},
      ip: '127.0.0.1',
    };
    const next = jest.fn();
    await verifyGitHubSignature(req, mockRes, next);

    expect(mockRes.status).toHaveBeenCalledWith(400);
  });

  it('should resolve workspace by repository full_name as fallback', async () => {
    const secret = 'fallback-secret';
    // No installation ID, no repository.id → only full_name path fires
    const body = { repository: { full_name: 'acme/api' } };

    // The middleware calls findOne once for full_name (installation and id branches are skipped)
    WorkspaceIntegration.findOne.mockResolvedValue({
      _id: 'wi-002',
      configuration: { webhookSecret: secret },
      status: 'ACTIVE',
    });

    // Build raw body buffer and compute correct HMAC for this body
    const rawBody = Buffer.from(JSON.stringify(body));
    const sig = 'sha256=' + require('crypto')
      .createHmac('sha256', secret).update(rawBody).digest('hex');

    const req = {
      headers: {
        'x-hub-signature-256': sig,
        'x-github-delivery': 'del-fallback',
        'x-github-event': 'push',
        'user-agent': 'GitHub-Hookshot/test',
      },
      body,
      rawBody,
      ip: '127.0.0.1',
    };

    const next = jest.fn();
    await verifyGitHubSignature(req, mockRes, next);

    expect(next).toHaveBeenCalled();
    expect(req.workspaceIntegration).toBeDefined();
  });
});
