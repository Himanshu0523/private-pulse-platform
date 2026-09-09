# Private Pulse Platform — System Architecture & Technical Blueprint

Welcome to the comprehensive architectural documentation for **Private Pulse Platform**, a real-time, privacy-focused, full-stack collaboration platform featuring E2E encrypted messaging, high-performance WebRTC SFU video/audio calls (powered by MediaSoup), Socket.IO real-time presence, AI transcription, and horizontal micro-scaling capabilities.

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
        ExpressApp["Express REST API"]
        SocketServer["Socket.IO Gateway"]
        SFUWorker["MediaSoup SFU Worker (WebRTC)"]
        WorkerJobs["Background Queue & Link Preview Workers"]
    end

    subgraph DataLayer ["Data & Infra Layer"]
        MongoDB[("MongoDB Atlas Database")]
        Redis[("Redis Cluster (Pub/Sub & Cache)")]
        MQ["RabbitMQ / BullMQ Message Queue"]
    end

    UI --> VercelCDN
    AxiosClient -->|"HTTPS REST Calls"| ExpressApp
    SocketClient -->|"WSS Real-time Events"| SocketServer
    MediaClient -->|"WebRTC RTP Audio/Video"| SFUWorker

    ExpressApp --> MongoDB
    ExpressApp --> Redis
    SocketServer <-->|"Adapter Horizontal Sync"| Redis
    SocketServer --> WorkerJobs
    WorkerJobs --> MQ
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
│                                         │        └───────────────────┬────────────────────┘
│  ┌───────────────────────────────────┐  │                            │
│  │ MongoDB Atlas (Managed Database)  │◄─┼────────────────────────────┤
│  └───────────────────────────────────┘  │                            │
│  ┌───────────────────────────────────┐  │                            │
│  │ Upstash / Redis (Pub/Sub Cache)   │◄─┼────────────────────────────┘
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
  - `pages/Files`: E2E Encrypted File Vault & Sharing Hub
  - `pages/Notifications`: Real-time Notification Engine
  - `components/ui`: Custom UI Tokens including `Spinner.jsx` (supports Conic Gradient rings, Anti-Flicker delays, and ARIA accessibility).

---

### 2. Backend API & Gateway (`/server`)
- **Runtime**: Node.js 18+ / Express.js
- **Gateway**: HTTP Server + Socket.IO Server integrated on the same port
- **Middleware Pipeline**:
  1. `cors` (Global CORS configured for `https://private-pulse-platform.vercel.app` & trusted origins)
  2. `requestId` (UUID tagging per request)
  3. `requestContext` (`AsyncLocalStorage` tracing across requests)
  4. `loggingMiddleware` & `metricsMiddleware`
  5. `helmet` & `compression`
  6. `express.json` (50MB limit for rich media)
  7. Router stack (`/api/auth`, `/api/rooms`, `/api/users`, `/api/messages`, etc.)
  8. `errorHandler` (Centralized status code & sanitized error responder)

---

### 3. Real-Time & Media Communication (`/server/src/socket` & `/server/src/mediasoup`)

#### Socket.IO Topology:
- **Authentication**: JWT token verification inside `io.use()` middleware before socket connection approval.
- **Rooms & Scoping**:
  - `user:{userId}`: Personal notifications & call invites.
  - `room:{roomId}`: Group messaging, presence updates, and active participant sync.
- **Scaling Adapter**: `@socket.io/redis-adapter` powered by Redis Pub/Sub client for multi-node backend horizontal expansion.

#### MediaSoup SFU (Selective Forwarding Unit):
- Converts traditional peer-to-peer WebRTC into a central SFU architecture for low-latency group video calls.
- **Router**: Configured with VP8, H264, and Opus codecs.
- **Transports**: WebRtcTransport creation for Producers (broadcasters) and Consumers (viewers).

---

### 4. Data Layer & Caching

| Component | Technology | Primary Purpose |
|---|---|---|
| **Primary DB** | MongoDB Atlas | User documents, Encrypted Message history, Group details, Audit logs |
| **Cache & Adapter** | Redis (Upstash) | Real-time user presence, Socket session mapping, Redis Pub/Sub adapter |
| **Worker Queue** | Message Queue / Workers | Async link previews (`linkPreview.worker.js`), AI transcription job processing |

---

## 🔒 Security & CORS Architecture

### 1. Cross-Origin Resource Sharing (CORS)
- Explicit origin matching for production domain `https://private-pulse-platform.vercel.app` and preview deployments matching `/^https:\/\/private-pulse-platform(-.*)?\.vercel\.app$/`.
- Preflight (`OPTIONS`) requests handled at the top of the Express middleware stack to prevent middleware execution blocks.

### 2. Authentication & Authorization
- **Argon2id Password Hashing**: Transparent lazy migration from bcrypt to `argon2id` (19MB memory, 2 time cost, 1 parallelism).
- **HaveIBeenPwned Breach Check**: K-anonymity SHA-1 lookup rejecting known compromised passwords on registration and password changes.
- **Refresh Token Family Rotation & Reuse Detection**: Redis-backed token lineage tracking (`refresh:{familyId}` & `sessions:{userId}`). Token reuse triggers immediate automatic family invalidation and session purge.
- **WebAuthn / Passkeys**: FIDO2/WebAuthn phishing-resistant authentication supporting hardware keys and biometric passkeys (`@simplewebauthn`).
- **Session Anomaly Detection**: Client device fingerprinting (IP hash + User-Agent) triggering step-up re-authentication on unrecognized logins.
- **Socket Authentication**: Handshake validation (`socket.handshake.auth.token`).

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
- `GET /api/users/profile` - User metadata & preferences
- `GET /api/conversations` - Active DM & Group conversation listing
- `GET /api/messages/:id` - Chat message pagination
- `POST /api/webrtc/transport` - WebRTC transport initialization for MediaSoup

---

*Documentation maintained automatically by Private Pulse Engineering Team.*
