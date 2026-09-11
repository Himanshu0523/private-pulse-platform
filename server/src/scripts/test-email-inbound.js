/**
 * test-email-inbound.js — Simulates a SendGrid Inbound Parse webhook POST.
 *
 * Usage:
 *   1. First activate email bridge for a channel:
 *      POST /api/integrations/email-bridge/activate  { channelId, workspaceId }
 *      -> returns emailAddress (e.g. ch-a1b2c3d4@pulse-mail.app)
 *
 *   2. Run this script with the generated email as argument:
 *      node server/src/scripts/test-email-inbound.js ch-a1b2c3d4@pulse-mail.app
 */

const http = require('http');

const targetEmail = process.argv[2] || 'ch-test1234@pulse-mail.app';
const PORT = process.env.PORT || 5000;

// Simulate SendGrid Inbound Parse form fields
const formFields = new URLSearchParams({
  to: targetEmail,
  from: '"Alice Smith" <alice@example.com>',
  subject: 'Bug Report: Login page not loading on Safari',
  text: 'Hi team,\n\nThe login page is throwing a 500 error on Safari 17. Steps to reproduce:\n1. Open Safari\n2. Navigate to /login\n3. Click "Sign In"\n\nExpected: Login form appears\nActual: White screen with console error\n\nAttaching screenshot.\n\nBest regards,\nAlice',
  html: '<div style="font-family: Arial;"><p>Hi team,</p><p>The login page is throwing a <strong>500 error</strong> on Safari 17. Steps to reproduce:</p><ol><li>Open Safari</li><li>Navigate to /login</li><li>Click "Sign In"</li></ol><p>Expected: Login form appears<br>Actual: White screen with console error</p><p>Attaching screenshot.</p><p>Best regards,<br>Alice</p></div>',
  envelope: JSON.stringify({
    to: [targetEmail],
    from: 'alice@example.com',
  }),
  SPF: 'pass',
  dkim: '{@example.com : pass}',
  spam_score: '0.5',
  'Message-ID': `test-${Date.now()}@example.com`,
  attachments: '0',
});

const postData = formFields.toString();

const options = {
  hostname: 'localhost',
  port: PORT,
  path: '/api/webhooks/email/inbound',
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    'Content-Length': Buffer.byteLength(postData),
  },
};

console.log(`\n📧 Simulating SendGrid Inbound Parse...`);
console.log(`   To: ${targetEmail}`);
console.log(`   From: alice@example.com`);
console.log(`   Subject: Bug Report: Login page not loading on Safari`);
console.log(`   POST http://localhost:${PORT}/api/webhooks/email/inbound\n`);

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log(`   Status: ${res.statusCode}`);
    console.log(`   Response: ${data}`);
    if (res.statusCode === 200) {
      console.log('\n✅ Inbound email accepted by webhook endpoint');
    } else {
      console.log('\n❌ Unexpected response');
    }
  });
});

req.on('error', (e) => {
  console.error(`\n❌ Request failed: ${e.message}`);
  console.log('   Make sure the server is running: npm run dev');
});

req.write(postData);
req.end();
