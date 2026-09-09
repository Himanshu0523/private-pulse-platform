# Private Pulse Platform — System Architecture & Technical Blueprint

Welcome to the comprehensive architectural documentation for **Private Pulse Platform**, a real-time, privacy-focused, full-stack collaboration platform featuring E2E encrypted messaging, high-performance WebRTC SFU video/audio calls (powered by MediaSoup), Enterprise Integrations (GitHub webhooks, BullMQ worker pipeline, pluggable adapter framework), Socket.IO real-time presence, AI transcription/replies, and horizontal micro-scaling capabilities.

---

## 📐 High-Level System Architecture Diagram

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (Vercel)"]
        UI["React 18 + Vite Frontend"]
        SocketClient["Socket.IO Client"]
        MediaClient["MediaSoup Device Client"]
        AxiosClient["Axios REST Client"]
    end

    subgraph CDN ["Edge & CDN"]
        VercelCDN["Vercel Global Edge Network"]
    end

    subgraph BackendLayer ["Backend Layer (Render / Node.js)"]
        ExpressApp["Express REST API Gateway"]
        WebhookIngress["HMAC SHA-256 Webhook Ingress"]
        SocketServer["Socket.IO Gateway"]
        SFUWorker["MediaSoup SFU Worker (WebRTC)"]
        WorkerJobs["BullMQ Integration Workers & Link Preview Jobs"]
    end

    subgraph DataLayer ["Data & Infra Layer"]
        MongoDB[("MongoDB Atlas Database")]
        Redis[("Redis Cluster (Pub/Sub & BullMQ Queues)")]
    end

    UI --> VercelCDN
    AxiosClient -->|"HTTPS REST Calls"| ExpressApp
    WebhookIngress -->|"Verified Event Ingestion"| WorkerJobs
    SocketClient -->|"WSS Real-time Events"| SocketServer
    MediaClient -->|"WebRTC RTP Audio/Video"| SFUWorker

    ExpressApp --> MongoDB
    ExpressApp --> Redis
    SocketServer <-->|"Adapter Horizontal Sync"| Redis
    ExpressApp --> WorkerJobs
    WorkerJobs <-->|"Queue Processing"| Redis
```

---

## 🌐 Deployment & Infrastructure Topology

```
┌─────────────────────────────────────────┐        ┌────────────────────────────────────────┐
│             Vercel Hosting              │        │             Render Hosting             │
│  (https://private-pulse-platform.vercel) │        │ (private-pulse-platform-backend.onrender)│
│                                         │        │                                        │
│  ┌───────────────────────────────────┐  │        │  ┌──────────────────────────────────┐  │
│  │   Vite + React 18 Single Page App │  │        │  │     Node.js + Express REST API    │  │
│  └───────────────────────────────────┘  │        │  └──────────────────────────────────┘  │
└────────────────────┬────────────────────┘        │  ┌──────────────────────────────────┐  │
                     │                             │  │     Socket.IO Real-time Gateway  │  │
                     │ HTTP / WSS                  │  └──────────────────────────────────┘  │
                     ▼                             │  ┌──────────────────────────────────┐  │
┌─────────────────────────────────────────┐        │  │    MediaSoup SFU Video Worker    │  │
│             External Services           │        │  └──────────────────────────────────┘  │
│                                         │        │  ┌──────────────────────────────────┐  │
│  ┌───────────────────────────────────┐  │        │  │     BullMQ Worker Pipeline       │  │
│  │ MongoDB Atlas (Managed Database)  │◄─┼────────┼──┤  (Integration Events & Previews) │  │
│  └───────────────────────────────────┘  │        │  └──────────────────────────────────┘  │
│  ┌───────────────────────────────────┐  │        └───────────────────┬────────────────────┘
│  │ Upstash / Redis (Pub/Sub & Queue) │◄─┼────────────────────────────┘
│  └───────────────────────────────────┘  │
└─────────────────────────────────────────┘
```

---

## 🧱 Layered System Blueprint

### 1. Frontend Architecture (`/client`)
- **Framework**: Vite + React 18
- **Styling**: Vanilla CSS + Tailwind CSS (v4) + Custom Design Tokens (Emerald Theme)
- **State & Data Fetching**: React Hooks, Context API (Auth Context, Socket Context, Theme Context), Axios Client
- **Real-Time Layer**: `socket.io-client` with auto-reconnection and authentication handshake tokens
- **Media Engine**: `mediasoup-client` for acquiring WebRTC audio/video tracks, producing RTP transport streams, and consuming peer streams.
- **Key Modules**:
  - `pages/Chat`: Direct Chat, Group Chat, Thread Messages, Voice/Video Call Overlays
  - `features/integrations`: `IntegrationOverview.jsx`, `IntegrationCard.jsx`, `GitHubEventCard.jsx`, `IntegrationEventMessage.jsx`
  - `pages/Files`: E2E Encrypted File Vault & Sharing Hub
  - `components/ui`: Custom UI Tokens including `Spinner.jsx` (supports Conic Gradient rings, Anti-Flicker delays, and ARIA accessibility).

---

### 2. Backend API & Gateway (`/server`)
- **Runtime**: Node.js 18+ / Express.js
- **Gateway**: HTTP Server + Socket.IO Server integrated on the same port
- **Middleware Pipeline**:
  1. `cors` (Global CORS configured for `https://private-pulse-platform.vercel.app` & trusted origins)
  2. `requestId` (UUID tagging per request)
  3. `requestContext` (`AsyncLocalStorage` tracing across requests)
  4. `rawBody` capture middleware (Preserves unmodified Buffer for HMAC webhook verification)
  5. Router stack (`/api/auth`, `/api/integrations`, `/api/webhooks`, `/api/conversations`, `/api/messages`, etc.)
  6. `errorHandler` (Centralized status code & sanitized error responder)

---

### 3. Real-Time & Media Communication (`/server/src/socket` & `/server/src/mediasoup`)

#### Socket.IO Topology:
- **Authentication**: JWT token verification inside `io.use()` middleware before socket connection approval.
- **Rooms & Scoping**:
  - `user:{userId}`: Personal notifications & call invites.
  - `room:{roomId}`: Group messaging, presence updates, active participant sync, and real-time integration event broadcasts.
- **Scaling Adapter**: `@socket.io/redis-adapter` powered by Redis Pub/Sub client for multi-node backend horizontal expansion.

---

### 4. Enterprise Integration Architecture (`/server/src/integrations` & `/server/src/workers`)

```mermaid
sequenceDiagram
    autonumber
    participant GitHub as GitHub Webhook
    participant Express as Express Webhook Router
    participant Queue as BullMQ Ingestion Queue
    participant Worker as Integration Worker Process
    participant Adapter as GitHubAdapter (Normalizer)
    participant DB as MongoDB (IntegrationEvent & Message)
    participant Socket as Socket.IO Gateway
    participant Client as React Client (GitHubEventCard)

    GitHub->>Express: POST /api/webhooks/github (X-Hub-Signature-256)
    Express->>Express: Verify HMAC SHA-256 signature using rawBody
    Express->>Queue: Push raw payload to integration:ingest queue
    Express-->>GitHub: 200 OK (Accepted)
    Queue->>Worker: Pick up job from Redis queue
    Worker->>Adapter: normalizeEvent(rawPayload, eventType)
    Adapter-->>Worker: Standardized NormalizedEvent object
    Worker->>DB: Store IntegrationEvent & create Message (type: INTEGRATION)
    Worker->>Socket: Emit event:created to target room
    Socket->>Client: Broadcast event payload over WSS
    Client->>Client: Render GitHubEventCard / IntegrationEventMessage UI
```

- **Pluggable BaseAdapter**: All integrations subclass `BaseAdapter`, implementing `validateConfig`, `authenticate`, `normalizeEvent`, and `executeAction`.
- **IntegrationRegistry**: Singleton pattern managing available adapters (`GitHubAdapter`, extensible to Sentry, Jira, Slack).
- **BullMQ Queue Topology**:
  - `integration:ingest`: Fast ingestion queue accepting incoming webhooks.
  - `integration:process`: Normalization & workspace resolution queue.
  - `integration:deliver`: Delivery queue publishing messages to MongoDB and Socket.IO.
  - `integration:retry`: Exponential backoff retry queue for transient network failures.

---

### 5. Data Layer & Caching

| Component | Technology | Primary Purpose |
|---|---|---|
| **Primary DB** | MongoDB Atlas | User documents, Encrypted Message history, IntegrationCatalogs, WorkspaceIntegrations, UserIntegrationCredentials (AES-256-GCM), IntegrationEvents, RoutingRules |
| **Cache & Queues** | Redis (Upstash) | Real-time user presence, Socket session mapping, BullMQ job queues, Redis Pub/Sub adapter |
| **Worker Queue** | BullMQ Workers | Asynchronous integration event processing (`integrationWorker.js`), async link previews (`linkPreview.worker.js`) |

---

## 🔒 Security & Auth Architecture

### 1. Zero-Trust Authentication Suite
- **Argon2id Password Hashing**: Transparent lazy migration from bcrypt to `argon2id` (19MB memory, 2 time cost, 1 parallelism).
- **HaveIBeenPwned Breach Check**: K-anonymity SHA-1 lookup rejecting known compromised passwords on registration and password changes.
- **Refresh Token Family Rotation & Reuse Detection**: Redis-backed token lineage tracking (`refresh:{familyId}` & `sessions:{userId}`). Token reuse triggers immediate automatic family invalidation and session purge.
- **WebAuthn / Passkeys**: FIDO2/WebAuthn phishing-resistant authentication supporting hardware keys and biometric passkeys (`@simplewebauthn`).
- **Session Anomaly Detection**: Client device fingerprinting (IP hash + User-Agent) triggering step-up re-authentication on unrecognized logins.

### 2. Integration Credential Encryption
- **AES-256-GCM**: Integration access tokens, API keys, and webhook secrets are encrypted at rest using AES-256-GCM with dynamic initialization vectors (IVs) and authentication tags via `credentialEncryption.service.js`.

---

## 📊 Summary of Main API Endpoints

- `POST /api/auth/register` - User registration with breach checking & Argon2id hashing
- `POST /api/auth/login` - User authentication, device anomaly check & JWT token family issue
- `POST /api/auth/refresh-token` - Refresh token rotation with reuse detection
- `POST /api/auth/signout-everywhere` - Revoke all active session families for user
- `GET /api/auth/passkeys/register-options` - Generate WebAuthn passkey registration challenge
- `POST /api/auth/passkeys/register-verify` - Verify WebAuthn registration credential
- `GET /api/auth/passkeys/login-options` - Generate WebAuthn passkey authentication challenge
- `POST /api/auth/passkeys/login-verify` - Verify WebAuthn passkey authentication credential
- `GET /api/integrations/catalog` - Fetch available integration catalog
- `POST /api/integrations/workspace` - Connect integration to workspace
- `POST /api/integrations/credentials` - Save AES-256-GCM encrypted credential
- `POST /api/integrations/routing` - Create event routing rule (repo -> channel mapping)
- `GET /api/integrations/events` - Query workspace integration event history
- `POST /api/webhooks/github` - GitHub HMAC SHA-256 verified webhook ingestion endpoint
- `GET /api/users/profile` - User metadata & preferences
- `GET /api/conversations` - Active DM & Group conversation listing
- `GET /api/messages/:id` - Chat message pagination
- `POST /api/webrtc/transport` - WebRTC transport initialization for MediaSoup

---

*Documentation maintained automatically by Private Pulse Engineering Team.*

