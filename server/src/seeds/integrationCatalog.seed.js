const mongoose = require('mongoose');
const IntegrationCatalog = require('../models/IntegrationCatalog');

const initialIntegrations = [
  {
    key: 'github',
    name: 'GitHub',
    description: 'Connect GitHub repositories, pull requests, issues, and automated workflows directly to channels.',
    provider: 'github',
    icon: 'github',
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
    key: 'jira',
    name: 'Jira Software',
    description: 'Track issue updates, sprint progress, and backlog tickets in real-time across Pulse channels.',
    provider: 'atlassian',
    icon: 'jira',
    category: 'PRODUCTIVITY',
    status: 'ACTIVE',
    capabilities: {
      webhookSupported: true,
      actionsSupported: true,
      oauthSupported: true,
      customWebhookSupported: false,
      emailBridgeSupported: false,
    },
    authType: 'OAUTH2',
    configurationSchema: {
      type: 'object',
      properties: {
        cloudId: { type: 'string' },
        projectKey: { type: 'string' },
      },
    },
    metadata: {
      docsUrl: 'https://developer.atlassian.com/cloud/jira/platform/',
      websiteUrl: 'https://www.atlassian.com/software/jira',
      supportUrl: 'https://support.atlassian.com',
      version: '1.0.0',
    },
  },
  {
    key: 'gitlab',
    name: 'GitLab',
    description: 'Stream merge request activities, CI/CD pipeline results, and issue discussions into channels.',
    provider: 'gitlab',
    icon: 'gitlab',
    category: 'DEVELOPER_TOOLS',
    status: 'ACTIVE',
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
        projectId: { type: 'string' },
      },
    },
    metadata: {
      docsUrl: 'https://docs.gitlab.com/ee/user/project/integrations/webhooks.html',
      websiteUrl: 'https://gitlab.com',
      supportUrl: 'https://about.gitlab.com/support',
      version: '1.0.0',
    },
  },
  {
    key: 'linear',
    name: 'Linear',
    description: 'Sync issue creation, cycles, milestones, and project roadmaps directly to development channels.',
    provider: 'linear',
    icon: 'linear',
    category: 'PRODUCTIVITY',
    status: 'ACTIVE',
    capabilities: {
      webhookSupported: true,
      actionsSupported: true,
      oauthSupported: true,
      customWebhookSupported: false,
      emailBridgeSupported: false,
    },
    authType: 'WEBHOOK_SECRET',
    configurationSchema: {
      type: 'object',
      properties: {
        webhookSecret: { type: 'string' },
        teamId: { type: 'string' },
      },
    },
    metadata: {
      docsUrl: 'https://developers.linear.app/docs',
      websiteUrl: 'https://linear.app',
      supportUrl: 'https://linear.app/contact',
      version: '1.0.0',
    },
  },
  {
    key: 'sentry',
    name: 'Sentry',
    description: 'Connect real-time error tracking and performance monitoring incident alerts.',
    provider: 'sentry',
    icon: 'sentry',
    category: 'MONITORING',
    status: 'ACTIVE',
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
    key: 'slack',
    name: 'Slack Sync',
    description: 'Bi-directional conversation bridging and notification forwarding with Slack workspaces.',
    provider: 'slack',
    icon: 'slack',
    category: 'COMMUNICATION',
    status: 'COMING_SOON',
    capabilities: {
      webhookSupported: true,
      actionsSupported: true,
      oauthSupported: true,
      customWebhookSupported: false,
      emailBridgeSupported: false,
    },
    authType: 'OAUTH2',
    configurationSchema: {
      type: 'object',
      properties: {
        channelId: { type: 'string' },
      },
    },
    metadata: {
      docsUrl: 'https://api.slack.com',
      websiteUrl: 'https://slack.com',
      supportUrl: 'https://slack.com/help',
      version: '1.0.0',
    },
  },
  {
    key: 'custom-webhook',
    name: 'Custom Webhook',
    description: 'Connect any external service, Jenkins build, or HTTP client via generic incoming webhooks.',
    provider: 'custom',
    icon: 'webhook',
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
  {
    key: 'email',
    name: 'Email Bridge',
    description: 'Turn channels into reachable inboxes with dedicated email addresses, SPF/DKIM verification, and spam filtering.',
    provider: 'email',
    icon: 'email',
    category: 'COMMUNICATION',
    status: 'ACTIVE',
    capabilities: {
      webhookSupported: true,
      actionsSupported: false,
      oauthSupported: false,
      customWebhookSupported: false,
      emailBridgeSupported: true,
    },
    authType: 'WEBHOOK_SECRET',
    configurationSchema: {
      type: 'object',
      properties: {
        allowedSenderDomains: { type: 'array' },
        blockedSenderDomains: { type: 'array' },
      },
    },
    metadata: {
      docsUrl: 'https://docs.privatepulse.app/email-bridge',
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
        { upsert: true, returnDocument: 'after', runValidators: true }
      );
    }
    console.log(`Successfully seeded ${initialIntegrations.length} IntegrationCatalog entries`);
  } catch (err) {
    console.error('Failed to seed IntegrationCatalog:', err);
    throw err;
  }
}

module.exports = { seedIntegrationCatalog, initialIntegrations };
