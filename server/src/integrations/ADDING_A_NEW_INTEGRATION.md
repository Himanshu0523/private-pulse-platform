# Adding a New Integration Provider

Follow these steps to add a new provider (e.g., Sentry, Linear, Jira) to the integration platform.

---

## Step 1: Add the catalog entry

Seed a new `IntegrationCatalog` entry in [`integrationCatalog.seed.js`](../seeds/integrationCatalog.seed.js):

```js
{
  key: 'sentry',
  name: 'Sentry',
  description: 'Real-time error tracking from Sentry.io',
  provider: 'sentry',
  icon: 'https://sentry.io/static/sentry.svg',
  category: 'monitoring',
  status: 'available',
  capabilities: {
    webhookSupported: true,
    actionsSupported: false,
    oauthSupported: true,
    customWebhookSupported: false,
  },
  authType: 'webhook_secret',
}
```

---

## Step 2: Create an Adapter

Create `server/src/integrations/sentry/SentryAdapter.js`:

```js
const BaseAdapter = require('../core/BaseAdapter');
const crypto = require('crypto');

class SentryAdapter extends BaseAdapter {
  constructor() {
    super();
    this.provider = 'sentry';
    this.supportedEvents = ['issue.created', 'issue.resolved', 'issue.assigned'];
  }

  verifyWebhook(rawBody, signature, secret) {
    // Sentry uses HMAC-SHA256 on the raw body
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
    } catch { return false; }
  }

  parseWebhook(body, headers) {
    return {
      source: 'sentry',
      eventType: body.action || headers['sentry-hook-resource'] || 'unknown',
      externalEventId: headers['sentry-hook-timestamp'] || `sentry-${Date.now()}`,
      metadata: {},
    };
  }

  normalizeEvent(rawPayload, eventType) {
    const issue = rawPayload.data?.issue || {};
    return {
      source: 'sentry',
      eventType,
      externalEventId: String(issue.id || Date.now()),
      title: issue.title || eventType,
      description: issue.culprit || '',
      url: issue.permalink || '',
      actor: {
        username: rawPayload.actor?.name || 'Sentry',
        avatarUrl: '',
        profileUrl: '',
      },
      timestamp: new Date().toISOString(),
      status: issue.status?.toUpperCase() || 'UNKNOWN',
      resource: { type: 'issue', id: issue.id },
      repository: null,
    };
  }
}

module.exports = new SentryAdapter();
```

---

## Step 3: Register the Adapter

In [`IntegrationRegistry.js`](./core/IntegrationRegistry.js), add in `_registerBuiltIns()`:

```js
const SentryAdapter = require('../sentry/SentryAdapter');
this.registerAdapter('sentry', SentryAdapter);
```

---

## Step 4: Add the Webhook Route

In [`webhook.routes.js`](../../routes/webhook.routes.js):

```js
const { verifySentrySignature } = require('../middleware/sentryAuth.middleware');
router.post('/sentry', verifySentrySignature, webhookController.handleSentryWebhookSecured);
```

Create a `sentryAuth.middleware.js` following the same pattern as `githubAuth.middleware.js`.

---

## Step 5: Add Routing Rules

Use the API to map Sentry projects → channels:

```
POST /api/integrations/routing
{
  "workspaceId": "<workspaceId>",
  "integrationId": "<sentryIntegrationId>",
  "externalResourceType": "service",
  "externalResourceId": "acme/api",   // Sentry project slug
  "channelId": "<conversationId>",
  "allowedEventTypes": ["issue.created", "issue.resolved"]
}
```

---

## Step 6: Create a Frontend Card (Optional)

Create `SentryEventCard.jsx` following the [`GitHubEventCard.jsx`](../../client/src/features/integrations/components/GitHubEventCard.jsx) pattern.

Register it in [`IntegrationEventMessage.jsx`](../../client/src/features/integrations/components/IntegrationEventMessage.jsx):

```jsx
{provider === 'sentry' && <SentryEventCard integrationMeta={meta} createdAt={createdAt} />}
```

---

## Step 7: Write Tests

Create `server/tests/sentryAdapter.test.js` following [`githubAdapter.test.js`](../../tests/githubAdapter.test.js).

At minimum, cover:
- `parseWebhook()`: extracts eventType from headers
- `normalizeEvent()`: produces correct NormalizedEvent shape
- `verifyWebhook()`: correct and incorrect signatures

---

## Architecture Summary

```
POST /api/webhooks/:provider
  → verifySignature middleware (HMAC per-provider)
  → webhook.controller.handleSecured
  → IntegrationPipelineService.ingestWebhook()
    → IntegrationRegistry.getAdapter(provider)
    → adapter.parseWebhook() + adapter.normalizeEvent()
    → BullMQ integrationEventsQueue.add()
  ← 200 { received: true }

[Worker] processIntegrationEvent(job)
  → IntegrationPipelineService.processQueuedEvent()
    → idempotency check
    → IntegrationRoutingRule lookup
    → Message.create({ senderType: 'INTEGRATION', integrationMeta })
  → Socket.IO broadcast → chat UI renders IntegrationEventMessage
```
