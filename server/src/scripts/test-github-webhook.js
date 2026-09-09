#!/usr/bin/env node
/**
 * test-github-webhook.js
 * 
 * Simulates a GitHub pull_request.opened webhook with HMAC-SHA256 signature.
 * Use to test the secured webhook endpoint locally.
 * 
 * Usage:
 *   WEBHOOK_SECRET=your-secret node server/src/scripts/test-github-webhook.js
 *   WEBHOOK_SECRET=your-secret WEBHOOK_URL=http://localhost:4000 node server/src/scripts/test-github-webhook.js
 */

const crypto = require('crypto');
const http = require('http');
const https = require('https');

const WEBHOOK_URL = process.env.WEBHOOK_URL || 'http://localhost:4000';
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'test-secret-change-me';
const DELIVERY_ID = crypto.randomUUID();

const pullRequestPayload = {
  action: 'opened',
  number: 42,
  pull_request: {
    id: 10001,
    number: 42,
    title: '[Test] Add integration pipeline',
    body: 'This PR adds the integration webhook ingestion pipeline.\n\nFixes #38.',
    html_url: 'https://github.com/acme/api/pull/42',
    state: 'open',
    merged: false,
    user: {
      login: 'test-user',
      avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4',
      html_url: 'https://github.com/test-user',
    },
  },
  repository: {
    id: 99999,
    name: 'api',
    full_name: 'acme/api',
    html_url: 'https://github.com/acme/api',
  },
  sender: {
    login: 'test-user',
    avatar_url: 'https://avatars.githubusercontent.com/u/1?v=4',
    html_url: 'https://github.com/test-user',
  },
  installation: {
    id: 12345, // Set to your GitHub App installation ID
  },
};

const body = JSON.stringify(pullRequestPayload);
const signature = 'sha256=' + crypto
  .createHmac('sha256', WEBHOOK_SECRET)
  .update(Buffer.from(body))
  .digest('hex');

const url = new URL('/api/webhooks/github', WEBHOOK_URL);
const options = {
  hostname: url.hostname,
  port: url.port || (url.protocol === 'https:' ? 443 : 80),
  path: url.pathname,
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
    'X-GitHub-Event': 'pull_request',
    'X-GitHub-Delivery': DELIVERY_ID,
    'X-Hub-Signature-256': signature,
    'User-Agent': 'GitHub-Hookshot/test',
  },
};

const lib = url.protocol === 'https:' ? https : http;

console.log(`\n🧪 Simulating GitHub webhook: pull_request.opened`);
console.log(`📬 Target:    ${WEBHOOK_URL}/api/webhooks/github`);
console.log(`🔑 Delivery:  ${DELIVERY_ID}`);
console.log(`🔐 Signature: ${signature.substring(0, 30)}...`);
console.log(`\n📦 Payload:   ${body.substring(0, 120)}...\n`);

const req = lib.request(options, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    const statusEmoji = res.statusCode === 200 ? '✅' : '❌';
    console.log(`${statusEmoji} Response: HTTP ${res.statusCode}`);
    try {
      console.log('   Body:', JSON.stringify(JSON.parse(data), null, 2));
    } catch {
      console.log('   Body:', data);
    }

    if (res.statusCode === 200) {
      console.log('\n🎉 Webhook accepted! Check your BullMQ queue for the queued job.');
    } else if (res.statusCode === 404) {
      console.log('\n⚠️  404: No active WorkspaceIntegration found for this payload.');
      console.log('   Make sure to seed a WorkspaceIntegration with installationId: 12345');
    } else if (res.statusCode === 401) {
      console.log('\n⚠️  401: Signature mismatch or missing. Check WEBHOOK_SECRET matches.');
    }
  });
});

req.on('error', (err) => {
  console.error(`❌ Request failed: ${err.message}`);
  console.log('\n💡 Is the server running? Try: npm run dev --prefix server');
});

req.write(body);
req.end();
