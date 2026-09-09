/**
 * @file githubAdapter.test.js
 * Tests for GitHubAdapter: normalizeEvent for all supported event types.
 */
const GitHubAdapter = require('../src/integrations/github/GitHubAdapter');

describe('GitHubAdapter', () => {
  describe('parseWebhook()', () => {
    it('should extract eventType from x-github-event + action', () => {
      const headers = {
        'x-github-event': 'pull_request',
        'x-github-delivery': 'del-123',
      };
      const body = { action: 'opened' };
      const result = GitHubAdapter.parseWebhook(body, headers);
      expect(result.eventType).toBe('pull_request.opened');
      expect(result.externalEventId).toBe('del-123');
      expect(result.source).toBe('github');
    });

    it('should handle push event (no action)', () => {
      const headers = { 'x-github-event': 'push', 'x-github-delivery': 'del-456' };
      const body = {};
      const result = GitHubAdapter.parseWebhook(body, headers);
      expect(result.eventType).toBe('push');
    });
  });

  describe('normalizeEvent() — pull_request.opened', () => {
    const payload = {
      action: 'opened',
      pull_request: {
        id: 101,
        number: 5,
        title: 'Add OAuth support',
        body: 'Implements Google OAuth.',
        html_url: 'https://github.com/acme/api/pull/5',
        state: 'open',
        merged: false,
        user: { login: 'alice', avatar_url: 'https://avatar/alice', html_url: 'https://github.com/alice' },
      },
      repository: { id: 999, name: 'api', full_name: 'acme/api', html_url: 'https://github.com/acme/api' },
      sender: { login: 'alice', avatar_url: 'https://avatar/alice', html_url: 'https://github.com/alice' },
    };

    it('should normalize to NormalizedEvent shape', () => {
      const n = GitHubAdapter.normalizeEvent(payload, 'pull_request.opened');
      expect(n.source).toBe('github');
      expect(n.eventType).toBe('pull_request.opened');
      expect(n.title).toContain('PR #5');
      expect(n.url).toBe('https://github.com/acme/api/pull/5');
      expect(n.actor.username).toBe('alice');
      expect(n.status).toBe('OPEN');
      expect(n.resource.type).toBe('pull_request');
      expect(n.resource.number).toBe(5);
      expect(n.repository.fullName).toBe('acme/api');
    });
  });

  describe('normalizeEvent() — pull_request.merged', () => {
    it('should show MERGED status when pr.merged=true', () => {
      const payload = {
        action: 'closed',
        pull_request: { id: 102, number: 6, title: 'Merge feature', merged: true, state: 'closed', html_url: '' },
        repository: { id: 999, name: 'api', full_name: 'acme/api', html_url: '' },
        sender: { login: 'bob' },
      };
      const n = GitHubAdapter.normalizeEvent(payload, 'pull_request.closed');
      expect(n.status).toBe('MERGED');
      expect(n.title).toContain('merged');
    });
  });

  describe('normalizeEvent() — push', () => {
    it('should normalize a push event', () => {
      const payload = {
        ref: 'refs/heads/main',
        head_commit: { id: 'abc1234', message: 'Fix the bug', timestamp: '2026-01-01T00:00:00Z' },
        commits: [{ id: 'abc1234', message: 'Fix the bug', url: '', author: { name: 'alice' } }],
        repository: { id: 999, name: 'api', full_name: 'acme/api', html_url: '' },
        sender: { login: 'alice' },
      };
      const n = GitHubAdapter.normalizeEvent(payload, 'push');
      expect(n.eventType).toBe('push');
      expect(n.title).toContain('main');
      expect(n.description).toContain('Fix the bug');
    });
  });

  describe('normalizeEvent() — issues.opened', () => {
    it('should normalize an issue event', () => {
      const payload = {
        action: 'opened',
        issue: { id: 201, number: 12, title: 'Bug: crash on login', body: 'Details...', html_url: '', state: 'open' },
        repository: { id: 999, name: 'api', full_name: 'acme/api', html_url: '' },
        sender: { login: 'charlie' },
      };
      const n = GitHubAdapter.normalizeEvent(payload, 'issues.opened');
      expect(n.title).toContain('Issue #12');
      expect(n.status).toBe('OPEN');
      expect(n.resource.type).toBe('issue');
    });
  });

  describe('verifyWebhook()', () => {
    it('should return true for correct signature', () => {
      const crypto = require('crypto');
      const secret = 'my-secret';
      const body = Buffer.from('{"test":true}');
      const sig = 'sha256=' + crypto.createHmac('sha256', secret).update(body).digest('hex');
      expect(GitHubAdapter.verifyWebhook(body, sig, secret)).toBe(true);
    });

    it('should return false for wrong signature', () => {
      const body = Buffer.from('{"test":true}');
      expect(GitHubAdapter.verifyWebhook(body, 'sha256=wrong', 'secret')).toBe(false);
    });

    it('should return false for missing signature', () => {
      expect(GitHubAdapter.verifyWebhook(Buffer.from('{}'), null, 'secret')).toBe(false);
    });
  });

  describe('generateIdempotencyKey()', () => {
    it('should produce deterministic keys', () => {
      const payload = { action: 'opened', number: 5 };
      const k1 = GitHubAdapter.generateIdempotencyKey('github', 'del-123', payload);
      const k2 = GitHubAdapter.generateIdempotencyKey('github', 'del-123', payload);
      expect(k1).toBe(k2);
      expect(k1.startsWith('github:del-123:')).toBe(true);
    });

    it('should produce different keys for different delivery IDs', () => {
      const payload = { x: 1 };
      const k1 = GitHubAdapter.generateIdempotencyKey('github', 'del-001', payload);
      const k2 = GitHubAdapter.generateIdempotencyKey('github', 'del-002', payload);
      expect(k1).not.toBe(k2);
    });
  });
});
