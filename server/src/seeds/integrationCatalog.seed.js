const mongoose = require('mongoose');
const IntegrationCatalog = require('../models/IntegrationCatalog');

const initialIntegrations = [
  {
    key: 'github',
    name: 'GitHub',
    description: 'Connect GitHub repositories, pull requests, and issues directly to channels.',
    provider: 'github',
    icon: '/icons/github.svg',
    category: 'DEVELOPER_TOOLS',
    status: 'ACTIVE',
    capabilities: {
      webhookSupported: true,
      actionsSupported: true,
      oauthSupported: true,
      customWebhookSupported: false,
      emailBridgeSupported: false,
    },
    authType: 'GITHUB_APP',
    configurationSchema: {
      type: 'object',
      properties: {
        appId: { type: 'string' },
        installationId: { type: 'number' },
        webhookSecret: { type: 'string' },
      },
      required: ['appId', 'installationId'],
    },
    metadata: {
      docsUrl: 'https://docs.github.com/en/apps',
      websiteUrl: 'https://github.com',
      supportUrl: 'https://support.github.com',
      version: '1.0.0',
    },
  },
  {
    key: 'sentry',
    name: 'Sentry',
    description: 'Connect real-time error tracking and performance monitoring alerts.',
    provider: 'sentry',
    icon: '/icons/sentry.svg',
    category: 'MONITORING',
    status: 'COMING_SOON',
    capabilities: {
      webhookSupported: true,
      actionsSupported: false,
      oauthSupported: false,
      customWebhookSupported: false,
      emailBridgeSupported: false,
    },
    authType: 'WEBHOOK_SECRET',
    configurationSchema: {
      type: 'object',
      properties: {
        webhookSecret: { type: 'string' },
      },
    },
    metadata: {
      docsUrl: 'https://docs.sentry.io',
      websiteUrl: 'https://sentry.io',
      supportUrl: 'https://sentry.io/support',
      version: '1.0.0',
    },
  },
  {
    key: 'custom-webhook',
    name: 'Custom Webhook',
    description: 'Connect any external service or HTTP client via generic webhooks.',
    provider: 'custom',
    icon: '/icons/webhook.svg',
    category: 'CUSTOM',
    status: 'ACTIVE',
    capabilities: {
      webhookSupported: true,
      actionsSupported: false,
      oauthSupported: false,
      customWebhookSupported: true,
      emailBridgeSupported: false,
    },
    authType: 'WEBHOOK_SECRET',
    configurationSchema: {
      type: 'object',
      properties: {
        webhookSecret: { type: 'string' },
      },
    },
    metadata: {
      docsUrl: 'https://docs.privatepulse.app/webhooks',
      websiteUrl: 'https://privatepulse.app',
      supportUrl: 'https://support.privatepulse.app',
      version: '1.0.0',
    },
  },
];

async function seedIntegrationCatalog() {
  try {
    for (const integration of initialIntegrations) {
      await IntegrationCatalog.findOneAndUpdate(
        { key: integration.key },
        integration,
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log('Successfully seeded IntegrationCatalog');
  } catch (err) {
    console.error('Failed to seed IntegrationCatalog:', err);
    throw err;
  }
}

module.exports = { seedIntegrationCatalog, initialIntegrations };
