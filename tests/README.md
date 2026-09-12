# 🧪 Pulse Platform — Automated Testing Suite

This directory contains the root testing structure and test harness across unit, integration, and end-to-end testing layers.

---

## 📁 Test Architecture

```
tests/
├── 📂 unit/                 # Pure function, validator, and isolated service unit tests
│   ├── auth.unit.test.js
│   ├── crypto.unit.test.js
│   └── validators.unit.test.js
│
├── 📂 integration/          # Multi-component integration tests (REST API + MongoDB + Redis)
│   ├── auth.api.test.js
│   ├── chat.api.test.js
│   ├── workspace.api.test.js
│   └── integrations.api.test.js
│
└── 📂 e2e/                  # End-to-end fullstack flows (Socket events, Mediasoup signaling, Webhooks)
    ├── realtime-messaging.e2e.test.js
    ├── call-signaling.e2e.test.js
    └── webhook-dispatch.e2e.test.js
```

---

## 🚀 Running Tests

```bash
# Run all unit tests
npm run test:unit

# Run API integration tests against test database (.env.test)
npm run test:integration

# Run full end-to-end test suite
npm run test:e2e
```
