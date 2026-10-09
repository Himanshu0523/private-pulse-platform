# Pulse Platform ⚡ — Private Collaboration for Engineering Teams

[![CI Pipeline](https://github.com/Himanshu0523/private-pulse-platform/actions/workflows/ci.yml)](https://github.com/Himanshu0523/private-pulse-platform/actions/workflows/ci.yml)
[![Performance Smoke Test](https://github.com/Himanshu0523/private-pulse-platform/actions/workflows/performance-smoke.yml)](https://github.com/Himanshu0523/private-pulse-platform/actions/workflows/performance-smoke.yml)
[![Tests Passing](https://img.shields.io/badge/Tests-196%20Passed%20(39%20Suites)-2ea44f?style=flat-square&logo=jest)](server/tests/)
[![Frontend](https://img.shields.io/badge/Frontend-Vercel%20Live-black?style=flat-square&logo=vercel)](https://private-pulse-platform.vercel.app)
[![Backend](https://img.shields.io/badge/Backend-Render%20API-46E3B7?style=flat-square&logo=render)](https://private-pulse-platform-backend.onrender.com)
[![WebRTC SFU](https://img.shields.io/badge/WebRTC-Mediasoup%20SFU-FF6B6B?style=flat-square&logo=webrtc)](https://mediasoup.org)

> **Built for engineering teams who value privacy, speed, and clean code — GitHub webhook streams, encrypted channel chat, and sub-50ms voice rooms in one unified workspace.**

---

### ⚡ 30-Second Recruiter & Evaluator Fast Track

| Resource | Link / Value |
| :--- | :--- |
| **Live App** | [https://private-pulse-platform.vercel.app](https://private-pulse-platform.vercel.app) |
| **1-Click Demo** | Click **"Reviewer Demo Mode (1-Click)"** on the login screen |
| **Demo Credentials** | `alex.vance@pulse.dev` / `DemoPassword123!` |
| **Capacity & Scalability** | [`docs/performance/capacity-estimates.md`](docs/performance/capacity-estimates.md) |
| **Architecture Spec** | [`ARCHITECTURE.md`](ARCHITECTURE.md) |
| **Security Model** | [`SECURITY.md`](SECURITY.md) |
| **Deployment Runbook** | [`docker-compose.production.yml`](docker-compose.production.yml) |

---

## 1. What is Pulse?

Pulse is an engineering collaboration platform built specifically for small software teams and open-source maintainers. Instead of noisy multi-purpose chats, Pulse unifies:
1. **GitHub Inbound Streams**: CI/CD failure alerts, pull request reviews, and commit pushes delivered via signed HMAC-SHA256 webhooks and BullMQ queues.
2. **Encrypted Engineering Chat**: Channel and incident discussions with client-side Web Crypto AES-GCM message encryption.
3. **WebRTC Voice Sync Rooms**: Sub-50ms team audio channels powered by a custom Mediasoup C++ Selective Forwarding Unit (SFU) with DTLS-SRTP encryption.
4. **Zero-Trust Auth & Lineage Rotation**: FIDO2 WebAuthn hardware passkeys and token-family refresh rotation with immediate reuse invalidation.

### Core Capabilities
* **High-Throughput Chat**: Channel-based messaging, nested thread discussions, file uploads, unread counts, and live typing indicators.
* **WebRTC Multi-Party Calling**: SFU-based audio/video routing that forwards incoming RTP packets to subscribers without re-encoding, preserving client CPU and network bandwidth.
* **Collaborative Whiteboard**: Synchronized SVG/canvas drawing surface for active meeting participants with real-time cursor broadcast.
* **Pluggable Integration Engine**: Inbound webhook normalization pipeline for GitHub (PRs, issues, pushes) and Sentry with HMAC-SHA256 verification and BullMQ async queues.
* **Enterprise Security Baseline**: Argon2id password hashing, HIBP pwned password checks, WebAuthn passkeys, TOTP 2FA, double-submit cookie CSRF protection, and AES-256-GCM encrypted credentials.

---

## ⚡ Performance & Scalability

Pulse is a real-time collaboration platform built with Node.js, Express, Socket.IO, Redis, MongoDB, BullMQ, and Mediasoup.

### Architecture
* **Horizontal API scaling**: Designed to run multiple stateless API instances behind an NGINX load balancer.
* **Distributed realtime**: Socket.IO gateways use a shared Redis adapter (`@socket.io/redis-adapter`) for cross-instance event distribution.
* **Asynchronous processing**: BullMQ background workers handle notifications, webhooks, and AI summarization tasks off the event loop.
* **Media isolation**: WebRTC media processing runs in native C++ Mediasoup worker processes, isolated from ordinary chat traffic.
* **Observability**: Performance evaluation includes latency percentiles (p50, p95, p99), throughput, error rates, and resource consumption.

### Benchmark Evidence
The current performance suite covers selected authentication, messaging, workspace, and Socket.IO scenarios.

| Measurement | Current Evidence |
| :--- | :--- |
| **HTTP feature scenarios** | 100 iterations per scenario in the reported run |
| **Socket.IO scenario** | 200 reported checks (2,777 conn/sec, p95 11ms) |
| **Reported HTTP latency** | Scenario-specific averages and p95/p99 values in [`latest-results.md`](docs/performance/latest-results.md) |
| **Multi-instance behavior** | Verified in [`server/tests/multiInstanceHorizontalScaling.test.js`](server/tests/multiInstanceHorizontalScaling.test.js) |
| **10K–50K sustained connections** | `[Projected]` Calculated in [`capacity-model.md`](docs/performance/capacity-model.md); not yet established by the feature benchmark alone |
| **1M concurrent connections** | `[Target]` Future architectural goal; not yet verified |

### Reproduce the Tests
```bash
# Run the local feature benchmark suite
npm run test:perf
```

> **Evidence & Documentation**:
> * [Scalability Architecture](docs/architecture/scalability.md)
> * [Benchmark Methodology](docs/performance/benchmark-methodology.md)
> * [Latest Benchmark Results](docs/performance/latest-results.md)
> * [Capacity Model](docs/performance/capacity-model.md)
> * [Performance Test Suite](tests/performance/runner.js)

### How to Interpret the Results
A benchmark result applies to its documented workload, deployment, and test duration. A successful HTTP feature test is not equivalent to sustaining thousands of persistent WebSocket connections. Connection capacity, event throughput, message-delivery latency, and WebRTC media capacity are evaluated separately.

Capacity claims are published only after the corresponding workload has been tested and the results are reproducible.

---

## 2. System Architecture at a Glance

```mermaid
flowchart TD
    subgraph Client ["Client Layer (React 18 + Vite)"]
        UI["Web Application UI"]
        SocketClient["Socket.IO Client"]
        MediaDevice["Mediasoup Device (RTP)"]
    end

    subgraph EdgeGateway ["Gateway & Ingress Layer (Express 5)"]
        RateLimit["express-rate-limit + CORS"]
        AuthGate["JWT / Passkey / CSRF Middleware"]
        WebhookIngress["HMAC-SHA256 Webhook Ingress"]
    end

    subgraph SFUEngine ["Media Layer (C++ Worker Pool)"]
        SFUWorker["Mediasoup SFU Worker"]
        Routers["Audio / Video RTP Routers"]
    end

    subgraph AsyncPipeline ["Background Queue Pipeline"]
        BullMQ["BullMQ Job Workers"]
        EventDispatcher["Integration Dispatcher"]
    end

    subgraph StateLayer ["Storage & Caching Layer"]
        MongoDB[("MongoDB Primary Store")]
        RedisCache[("Redis Pub/Sub & Token Family Cache")]
    end

    UI -->|"HTTPS REST Calls"| RateLimit
    RateLimit --> AuthGate --> MongoDB
    WebhookIngress -->|"Verified Payloads"| BullMQ
    BullMQ --> EventDispatcher --> SocketClient

    SocketClient <-->|"WebSockets (WSS)"| RateLimit
    RateLimit <-->|"@socket.io/redis-adapter"| RedisCache

    MediaDevice <-->|"DTLS-SRTP Audio/Video"| SFUWorker
    SFUWorker --- Routers
```

---

## 3. High-Signal Implementation Proofs

Below are key security and architectural patterns extracted directly from the production backend. Standalone sample files are available in [`docs/code-samples/`](docs/code-samples/).

### A. Token-Family Lineage Rotation with Reuse Invalidation
*Source: [`server/src/services/tokenFamily.service.js`](server/src/services/tokenFamily.service.js) | Verified in [`tests/security/authentication.test.js`](server/tests/security/authentication.test.js)*

When an attacker attempts to replay an old or stolen refresh token, the server detects the token ID mismatch, immediately nukes the entire family lineage from Redis, and invalidates all concurrent sessions for that user across all devices:

```javascript
// Detect token reuse across refresh family lineage
if (family.currentTokenId !== tokenId) {
  console.warn(`[TokenReuseDetected] Family ${familyId} compromised! Revoking all sessions.`);
  
  // Nuke compromised family and all associated user sessions
  await redis.del(`refresh:${familyId}`);
  const activeFamilies = await redis.smembers(`sessions:${family.userId}`);
  if (activeFamilies?.length) {
    await redis.del(...activeFamilies.map(f => `refresh:${f}`));
    await redis.del(`sessions:${family.userId}`);
  }

  // Record audit trail in immutable security log
  await ComplianceLog.create({
    userId: family.userId,
    action: 'TOKEN_REUSE_DETECTED',
    status: 'FAILURE',
    metadata: { familyId, presentedTokenId: tokenId }
  });

  return { status: 'compromised', message: 'Token reuse detected. All sessions revoked.' };
}
```

### B. Constant-Time HMAC-SHA256 Webhook Verification
*Source: [`server/src/integrations/github/GitHubAdapter.js`](server/src/integrations/github/GitHubAdapter.js) | Verified in [`tests/githubWebhook.test.js`](server/tests/githubWebhook.test.js)*

Webhook payloads are verified against raw request buffers using constant-time comparisons to prevent timing side-channel attacks:

```javascript
const expected = 'sha256=' + crypto
  .createHmac('sha256', secret)
  .update(rawBody)
  .digest('hex');

const sigBuf = Buffer.from(signature);
const expBuf = Buffer.from(expected);

// Timing-safe comparison to prevent side-channel leakage
if (sigBuf.length !== expBuf.length) return false;
return crypto.timingSafeEqual(sigBuf, expBuf);
```

### C. AES-256-GCM Credential Encryption with Context AAD Binding
*Source: [`server/src/services/credentialEncryption.service.js`](server/src/services/credentialEncryption.service.js) | Verified in [`tests/credentialEncryption.test.js`](server/tests/credentialEncryption.test.js)*

OAuth tokens and third-party integration secrets are encrypted with AES-256-GCM. Additional Authenticated Data (AAD) binds the ciphertext to the specific `workspaceId` and `userId`, preventing token transposition across tenants:

```javascript
const iv = crypto.randomBytes(12); // 96-bit GCM IV
const cipher = crypto.createCipheriv('aes-256-gcm', masterKey, iv);

// Bind ciphertext to workspace and user context via AAD
if (context.workspaceId && context.userId) {
  const aad = `${context.workspaceId}:${context.userId}:${context.purpose || ''}`;
  cipher.setAAD(Buffer.from(aad, 'utf8'));
}

let encrypted = cipher.update(plaintext, 'utf8', 'hex');
encrypted += cipher.final('hex');
const tag = cipher.getAuthTag(); // 128-bit authentication tag
```

---

## 4. Technology Stack

| Layer | Technologies | Key Architectural Responsibility |
| :--- | :--- | :--- |
| **Frontend** | React 18, Vite, Tailwind CSS | Responsive component architecture, optimistic updates, audio/video elements |
| **Real-Time Gateway** | Node.js, Express 5, Socket.IO | Connection handshakes, channel rooms, event routing, presence heartbeats |
| **WebRTC Media Server** | Mediasoup SFU (C++ worker) | Low-latency audio/video packet forwarding, simulcast, zero transcoding |
| **Asynchronous Jobs** | BullMQ, Redis | Webhook ingestion, normalization pipeline, retry queues, link previews |
| **Primary Database** | MongoDB Atlas, Mongoose | Document storage for users, workspaces, channels, messages, and audit logs |
| **Cache & Pub/Sub** | Redis (Upstash / Local) | `@socket.io/redis-adapter` cluster bus, token families, presence state |
| **Authentication** | Argon2id, `@simplewebauthn`, JWT | FIDO2 hardware passkeys, TOTP 2FA, dual-token rotation, HIBP checks |
| **CI / CD** | GitHub Actions, Docker, Vercel, Render | Automated testing pipeline, multi-container images, automated deployment |

---

## 5. Load Testing & Performance Targets

The system includes reproducible load-testing scenarios in [`tests/load/`](tests/load/) to validate connection scaling and throughput under simulated production workloads:

* **WebSocket Chat Engine (`tests/load/ws-load-test.yml`)**:
  * **Tool**: Artillery
  * **Target**: 1,200–1,500 concurrent WebSocket connections maintaining broadcast message latency under 35ms.
  * **Command**: `artillery run tests/load/ws-load-test.yml`
* **API Gateway Throughput (`tests/load/api-test.js`)**:
  * **Tool**: k6 / Autocannon
  * **Target**: 800+ requests/sec across authenticated REST endpoints with zero dropped connections.
  * **Command**: `node tests/load/api-test.js`
* **In-Tree Latency Benchmark Runner (`tests/load/benchmark-runner.js`)**:
  * Evaluates p50, p95, and p99 latency distributions across message buffers and Redis cache layers.
  * **Command**: `node tests/load/benchmark-runner.js`

---

## 6. Automated Testing & Verification
 
The test suite spans unit domain logic, multi-instance Redis synchronization, WebRTC media session policies, cryptographic guarantees, and end-to-end integration workflows.
 
```bash
# Run the complete test suite (39 suites, 196 tests)
npm test --prefix server

# Run multi-instance horizontal scaling tests
npm test --prefix server -- tests/multiInstanceHorizontalScaling.test.js

# Run security & cryptographic verification tests
npm test --prefix server -- tests/security/
```

### ✅ Test Suite Results
```text
Test Suites: 39 passed, 39 total
Tests:       196 passed, 196 total
Snapshots:   0 total
Time:        5.124 s
Exit Code:   0
```

---

## 7. Local Development & Setup

### Prerequisites
- Node.js `>= 20.0.0`
- MongoDB running locally on `localhost:27017` or a MongoDB Atlas URI
- Redis running on `localhost:6379`
- C++ build tools (`python3`, `make`, `g++`) for native Mediasoup worker compilation

### Installation
```bash
# 1. Clone the repository
git clone https://github.com/Himanshu0523/private-pulse-platform.git
cd private-pulse-platform

# 2. Setup Server Environment
cd server
npm install
cp .env.example .env
# Start the server (runs on http://localhost:5000)
npm run dev

# 3. Setup Client Environment (in a separate terminal)
cd ../client
npm install
# Start the Vite dev server (runs on http://localhost:5173)
npm run dev
```

### Docker Compose (All-in-One)
```bash
# Spin up MongoDB, Redis, backend, and frontend containers
docker-compose up --build
```

---

## 8. Centralized Documentation Hub

For in-depth architectural specifications and subsystem runbooks, visit the [**Master Documentation Hub**](docs/README.md):

* 🏛️ [**Architecture Blueprints**](ARCHITECTURE.md) & [Docs Architecture](docs/architecture/overview.md) — Domain boundaries, SFU topology, and database design.
* 🛡️ [**Cryptographic Security Model**](SECURITY.md) — Primitives (AES-GCM, Argon2id, DTLS-SRTP) and trust boundaries.
* 🔍 [**STRIDE Threat Model**](THREAT-MODEL.md) — Attack vectors, spoofing/tampering analysis, and mitigations.
* 🚀 [**Deployment Runbook**](DEPLOYMENT.md) & [Docs Operations](docs/operations/deployment-guide.md) — Production setup for Render, Vercel, Docker, and Coturn TURN.
* 🤝 [**Contributing Guide**](CONTRIBUTING.md) — Local setup, linting, testing, and PR conventions.
* 📡 [**API Specification**](docs/api/api-specification.md) — REST endpoint schemas, error envelopes, and Socket.IO events.

---

## 9. Honest Cryptographic Boundaries & Security Model

Pulse adheres to precise cryptographic honesty:

* **What is encrypted client-side**: Direct messages and sensitive channel posts are encrypted in the browser with AES-256-GCM via the Web Crypto API before transmission.
* **What the server sees**: The backend manages routing, authentication, timestamps, workspace memberships, and encrypted blobs. The server never has access to client-side private keys stored in browser IndexedDB.
* **Voice & Video Media**: Media streams use WebRTC DTLS-SRTP. The Mediasoup SFU terminates the DTLS handshake to route RTP packets without decoding/transcoding video frames.
* **Server Secrets**: Integration credentials (e.g. GitHub OAuth tokens) are stored in MongoDB encrypted via AES-256-GCM with tenant-isolated Additional Authenticated Data (AAD).

---

## 10. Known Limitations & Production Trade-Offs

1. **Free Tier Cold Starts**: The backend is hosted on Render's free tier. Inactive instances take ~30–50s to wake from sleep.
2. **SFU NAT Traversal**: In restrictive corporate networks with symmetric NATs, WebRTC requires an active TURN relay server (`coturn`).
3. **Multi-Device Key Sync**: Client-side encryption keys currently reside in browser local storage / IndexedDB; cross-device key backup is in progress.
4. **Queue Scalability**: BullMQ worker processing relies on single-cluster Redis memory capacity before sharding.