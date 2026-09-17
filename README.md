# Pulse Platform ⚡ — Real-Time Collaboration & Media System

[![CI Pipeline](https://github.com/Himanshu0523/private-pulse-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/Himanshu0523/private-pulse-platform/actions/workflows/ci.yml)
[![Docker Image CI](https://github.com/Himanshu0523/private-pulse-platform/actions/workflows/docker-image.yml/badge.svg)](https://github.com/Himanshu0523/private-pulse-platform/actions/workflows/docker-image.yml)
[![Tests Passing](https://img.shields.io/badge/Tests-136%20Passed%20(21%20Suites)-2ea44f?style=flat-square&logo=jest)](tests/)
[![Frontend](https://img.shields.io/badge/Frontend-Vercel%20Live-black?style=flat-square&logo=vercel)](https://private-pulse-platform.vercel.app)
[![Backend](https://img.shields.io/badge/Backend-Render%20API-46E3B7?style=flat-square&logo=render)](https://private-pulse-platform-backend.onrender.com)
[![WebRTC SFU](https://img.shields.io/badge/WebRTC-Mediasoup%20SFU-FF6B6B?style=flat-square&logo=webrtc)](https://mediasoup.org)

> 📌 **Live Deployments & Infrastructure Notice:**
> - **Web Application (Vercel):** [https://private-pulse-platform.vercel.app](https://private-pulse-platform.vercel.app)
> - **Backend API Service (Render):** [https://private-pulse-platform-backend.onrender.com/api](https://private-pulse-platform-backend.onrender.com/api)
> - *Note: The backend service is hosted on Render's free tier. If inactive, the initial request may take ~30–50 seconds to spin up from cold sleep.*

---

## 1. What is Pulse Platform?

**Pulse Platform** is a fullstack real-time team collaboration system built from the ground up to support instant messaging, multi-party WebRTC audio/video conferencing, collaborative canvas whiteboards, and third-party webhook integrations.

Rather than relying on third-party SaaS communication APIs, Pulse implements its own **Selective Forwarding Unit (SFU)** using Mediasoup C++ native workers, an event-driven **Socket.IO + Redis** clustering layer, and a **zero-trust authentication architecture** with hardware passkeys (FIDO2) and token-family rotation.

### Core Capabilities
* **High-Throughput Chat**: Channel-based messaging, nested thread discussions, file uploads, unread counts, and live typing indicators.
* **WebRTC Multi-Party Calling**: SFU-based audio/video routing that forwards incoming RTP packets to subscribers without re-encoding, preserving client CPU and network bandwidth.
* **Collaborative Whiteboard**: Synchronized SVG/canvas drawing surface for active meeting participants with real-time cursor broadcast.
* **Pluggable Integration Engine**: Inbound webhook normalization pipeline for GitHub (PRs, issues, pushes) and Sentry with HMAC-SHA256 verification and BullMQ async queues.
* **Enterprise Security Baseline**: Argon2id password hashing, HIBP pwned password checks, WebAuthn passkeys, TOTP 2FA, double-submit cookie CSRF protection, and AES-256-GCM encrypted credentials.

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

The backend test suite verifies authentication security, multi-tenant workspace isolation, cryptographic proofs, and queue processing.

```bash
# Run the complete test suite (21 suites, 136 tests)
npm test --prefix server

# Run security & cryptographic test suites only
npm test --prefix server -- tests/security/
```

### ✅ Test Suite Results
```
Test Suites: 21 passed, 21 total
Tests:       136 passed, 136 total
Snapshots:   0 total
Time:        4.585 s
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

* 🏛️ [**Architecture Blueprints**](docs/architecture/overview.md) — Domain boundaries, SFU topology, and database design.
* 📡 [**API Specification**](docs/api/api-specification.md) — REST endpoint schemas, error envelopes, and Socket.IO events.
* 🛡️ [**Security Matrix**](docs/security/authorization-matrix.md) — RBAC role permissions and [73-Point Testing Checklist](docs/security/testing-checklist.md).
* 🚀 [**Deployment Runbook**](docs/operations/deployment-guide.md) — Step-by-step production setup for Render, Vercel, and Docker.
* 📖 [**Codebase Walkthrough**](docs/guides/codebase-walkthrough.md) — Component catalog and [Folder Structure](docs/guides/folder-structure.md).
* 📐 [**Architecture Decision Records (ADRs)**](docs/adr/) — Formal records on SFU selection, storage tiers, and Redis caching.