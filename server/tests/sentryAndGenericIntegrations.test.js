const SentryAdapter = require('../src/integrations/sentry/SentryAdapter');
const GenericWebhookAdapter = require('../src/integrations/generic/GenericWebhookAdapter');
const integrationRegistry = require('../src/integrations/core/IntegrationRegistry');

describe('Phases 4 & 5 — Sentry Incident & Generic Custom Webhook Adapters', () => {
  describe('Phase 4 — SentryAdapter & Incident Normalization', () => {
    test('IntegrationRegistry registers SentryAdapter', () => {
      expect(integrationRegistry.hasAdapter('sentry')).toBe(true);
      const adapter = integrationRegistry.getAdapter('sentry');
      expect(adapter).toBe(SentryAdapter);
    });

    test('SentryAdapter normalizes critical error issue into CRITICAL incident shape', () => {
      const rawPayload = {
        action: 'created',
        project_name: 'payment-service',
        project_slug: 'payments',
        issue: {
          id: '109283',
          shortId: 'PAY-42',
          title: 'DatabaseConnectionTimeout: Failed to acquire pool connection',
          culprit: 'services/database.js in connect',
          permalink: 'https://sentry.io/organizations/acme/issues/109283/',
          firstSeen: '2026-09-09T18:00:00Z',
          project: { id: '99', name: 'payment-service' },
        },
        event: {
          environment: 'production',
        },
      };

      const normalized = SentryAdapter.normalizeEvent(rawPayload, 'issue.created');

      expect(normalized.source).toBe('sentry');
      expect(normalized.status).toBe('CRITICAL');
      expect(normalized.title).toContain('🚨 [Critical Incident]');
      expect(normalized.title).toContain('DatabaseConnectionTimeout');
      expect(normalized.description).toContain('payment-service');
      expect(normalized.description).toContain('production');
      expect(normalized.url).toBe('https://sentry.io/organizations/acme/issues/109283/');
      expect(normalized.resource.type).toBe('incident');
    });

    test('SentryAdapter normalizes resolved issue event', () => {
      const rawPayload = {
        action: 'resolved',
        issue: {
          id: '109283',
          title: 'DatabaseConnectionTimeout resolved',
          permalink: 'https://sentry.io/organizations/acme/issues/109283/',
        },
      };

      const normalized = SentryAdapter.normalizeEvent(rawPayload, 'issue.resolved');

      expect(normalized.status).toBe('RESOLVED');
      expect(normalized.title).toContain('✅ [Incident Resolved]');
    });
  });

  describe('Phase 5 — GenericWebhookAdapter & Custom Webhooks', () => {
    test('IntegrationRegistry registers GenericWebhookAdapter', () => {
      expect(integrationRegistry.hasAdapter('generic')).toBe(true);
      const adapter = integrationRegistry.getAdapter('generic');
      expect(adapter).toBe(GenericWebhookAdapter);
    });

    test('GenericWebhookAdapter normalizes custom JSON payload from external app (e.g. Jenkins)', () => {
      const customPayload = {
        title: 'Jenkins Build #42 Failed',
        description: 'Compilation failed in module backend-services',
        url: 'https://jenkins.company.org/job/backend/42',
        status: 'FAILED',
        author: 'Jenkins CI',
        service: 'Jenkins',
      };

      const normalized = GenericWebhookAdapter.normalizeEvent(customPayload, 'build.failed');

      expect(normalized.source).toBe('generic');
      expect(normalized.title).toBe('Jenkins Build #42 Failed');
      expect(normalized.description).toContain('Compilation failed');
      expect(normalized.url).toBe('https://jenkins.company.org/job/backend/42');
      expect(normalized.status).toBe('FAILED');
      expect(normalized.actor.username).toBe('Jenkins CI');
    });

    test('GenericWebhookAdapter normalizes unformatted text or arbitrary JSON best-effort', () => {
      const arbitraryPayload = {
        event: 'deploy',
        environment: 'staging',
        version: 'v2.4.1',
      };

      const normalized = GenericWebhookAdapter.normalizeEvent(arbitraryPayload, 'custom.deploy');

      expect(normalized.source).toBe('generic');
      expect(normalized.title).toBe('Custom Webhook Event (custom.deploy)');
      expect(normalized.description).toContain('staging');
      expect(normalized.status).toBe('INFO');
    });
  });
});
