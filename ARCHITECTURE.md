# System Architecture & Technical Specifications

Pulse is a real-time, client-encrypted collaboration platform built for software engineering teams. This document details the component architecture, data flows, protocols, failure recovery behaviors, and engineering trade-offs.

---

## 1. High-Level Architecture Diagram

```text
                               ┌─────────────────────────────────────────┐
                               │             Client Browser              │
                               │   React 19 + Vite + Web Crypto API      │
                               └──────┬──────────────────────┬───────────┘
                                      │                      │
                      HTTPS / REST    │                      │  WebSocket (WSS)
                      Payloads (JSON) │                      │  Bidirectional Events
                                      ▼                      ▼
                     ┌──────────────────────────────────────────────┐
                     │          API Gateway & Socket Server         │
                     │          Node.js / Express 5 + Socket.IO     │
                     └──────┬─────────────────┬──────────────┬──────┘
                            │                 │              │
         State Persistence  │     Pub/Sub &   │   Background │
         & Account Metadata │     Session     │   Jobs       │
                            ▼                 ▼              ▼
                     ┌────────────┐    ┌─────────────┐  ┌─────────────┐
                     │  MongoDB   │    │ Redis 7     │  │   BullMQ    │
                     │  Replica   │    │ Pub/Sub &   │  │   Worker    │
                     │   Cluster  │    │ Token Store │  │   Queues    │
                     └────────────┘    └─────────────┘  └──────┬──────┘
                                                               │
                                                               ▼
                                                        ┌─────────────┐
                                                        │   GitHub    │
                                                        │  Webhooks   │
                                                        └─────────────┘

                               ┌─────────────────────────────────────────┐
                               │           WebRTC Media Layer            │
                               │  Mediasoup SFU (C++ Multi-Core Pool)    │
                               │        + RFC 5764 DTLS-SRTP             │
                               └─────────────────────────────────────────┘
```

---

## 2. Component Breakdown & Responsibilities

### A. Client Layer (`client/`)
- **Technology**: React 19, Vite, TailwindCSS v4, TanStack React Query, Zustand.
- **Role**: Renders the application UI, handles user input, performs client-side AES-GCM-256 encryption via the native Web Crypto API, and manages WebRTC audio/video peer connections via `mediasoup-client`.
- **Security Boundary**: Encryption keys are generated in browser memory and stored in origin-isolated browser IndexedDB.

### B. REST API & Gateway (`server/src/controllers/`, `server/src/routes/`)
- **Technology**: Node.js, Express 5.
- **Role**: User authentication (Argon2id password hashing, WebAuthn passkeys, token-family refresh rotation), workspace provisioning, channel authorization, and encrypted file blob uploads.
- **Failure Behavior**: Stateless; instances can scale horizontally behind an L7 load balancer.

### C. Real-Time WebSocket Gateway (`server/src/sockets/`)
- **Technology**: Socket.IO clustered via `@socket.io/redis-adapter`.
- **Role**: Sub-second event dispatch (message delivery, typing indicators, user presence, voice room roster updates).
- **Failure Behavior**: Client automatically reconnects with exponential backoff and synchronizes unread counters upon reconnection.

### D. Media Layer / SFU (`server/src/services/mediasoup.service.js`)
- **Technology**: Mediasoup C++ native worker threads.
- **Role**: Selective Forwarding Unit (SFU) for multi-party voice rooms and screen sharing. Receives single media streams from producers and routes them to subscribers without transcoding, preserving server CPU and client battery.
- **Transport**: WebRTC DTLS-SRTP over UDP with STUN/TURN fallback.

### E. Background Queue Pipeline (`server/src/queues/`)
- **Technology**: BullMQ backed by Redis.
- **Role**: Asynchronously parses, cryptographically verifies, and dispatches inbound third-party webhooks (e.g. GitHub push/PR/issue/CI events) into workspace channels.

---

## 3. Data Flow Specifications

### 1. Encrypted Message Sending Flow
1. User types message in browser.
2. Web Crypto API generates 96-bit random IV and encrypts text with conversation symmetric key (`AES-GCM-256`).
3. Browser emits `send_message` payload `{ conversationId, ciphertext, iv, keyVersion }` over WebSocket.
4. Server verifies sender membership in `conversationId`.
5. Server persists ciphertext into MongoDB and publishes event through Redis adapter.
6. Recipient clients receive ciphertext event and decrypt locally in browser memory.

### 2. GitHub Webhook Ingress Flow
1. GitHub triggers webhook on PR open or failed CI workflow.
2. Gateway verifies `X-Hub-Signature-256` HMAC against stored repository secret.
3. Raw event is enqueued in BullMQ worker queue with exponential retry policy.
4. Worker normalizes payload into structured engineering alert and broadcasts to `#engineering` or `#incidents`.

---

## 4. Engineering Trade-offs & Production Limitations

1. **Client-Side Key Storage**: Keys reside in IndexedDB for convenience without requiring server-side key escrow. Clearing browser data without an exported backup key will invalidate access to historical message ciphertext.
2. **SFU vs MCU**: An SFU avoids expensive server-side video transcoding, but aggregate downstream bandwidth increases linearly with active video participants per room.
3. **Opt-in AI Summarization**: AI summarization features require client-side decrypted context to be supplied to the inference engine solely for the user-triggered request.
