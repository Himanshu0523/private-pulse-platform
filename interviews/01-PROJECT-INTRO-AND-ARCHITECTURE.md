# Module 01 — Project Introduction & High-Level Architecture

> **Covered Question Sections**: 0 (Project Introduction) & 1 (Architecture Deep Dive)

---

## 🚀 Section 0: Project Introduction (Elevator Pitch & Core Problem)

### Q0.1: Tell me about your Pulse-Platform project.
**Answer**:
Pulse-Platform is an enterprise-grade, real-time collaboration application designed for high-concurrency developer workflows. It unifies instant text messaging, multi-party WebRTC video calling, AI-powered contextual assistance (via Groq/Llama-3 and Pinecone semantic search), and asynchronous developer tool integrations (such as GitHub, Sentry, and custom webhooks). 

Technically, it is built as a **modular monolith with microservices-oriented domain boundaries**:
- **Frontend**: React 18, Vite, Tailwind CSS, React Query (TanStack Query), and Socket.IO-client.
- **API Gateway & Core Server**: Node.js, Express, Socket.IO Server.
- **Async Workers**: BullMQ queues powered by Redis.
- **Media Processing**: Mediasoup C++ SFU worker sub-processes.
- **Databases**: MongoDB Atlas (primary persistence) and Redis (state, caching, socket adapter, and queue backend).
- **Security**: Argon2id password hashing, WebAuthn (Passkeys), AES-256-GCM authenticated credential encryption, and timing-safe HMAC signature verification.

---

### Q0.2: What problem does Pulse-Platform solve and why did you build it?
**Answer**:
Modern team collaboration platforms like Slack and Microsoft Teams often separate developer context (pull requests, CI/CD alerts, incident logs) from real-time communication (chat, video). Existing apps either lock developer tooling behind rigid plugins or suffer from extreme latency degradation under high real-time throughput.

Pulse solves three key problems:
1. **Developer Tool Integration at Scale**: Ingesting high-volume webhooks (~1,200 webhooks/sec) without blocking real-time chat socket loops.
2. **Bandwidth-Efficient Multi-Party Calls**: Providing low-latency (<50ms media latency) group video calling using an SFU (Mediasoup) rather than resource-heavy WebRTC mesh.
3. **Contextual Semantic Search & AI**: Enabling zero-friction search across past workspace discussions and automated conversation summaries using vector embeddings.

---

### Q0.3: What is the complete architecture? Draw the architecture on a whiteboard.
**Answer**:

```
                       ┌────────────────────────────────────────┐
                       │          Client (React / Vite)         │
                       └───────────────────┬────────────────────┘
                                           │
                        ┌──────────────────┴──────────────────┐
                        │ REST API (HTTPS)  │ WebSockets (WSS)│
                        ▼                     ▼               │
           ┌──────────────────────────────────────────────┐   │ WebRTC (RTP/UDP)
           │            Express API Gateway               │   │
           │  (Auth Middleware, Rate Limiter, Controllers)│   │
           └──────┬──────────────────┬──────────────┬─────┘   │
                  │                  │              │         │
                  ▼                  ▼              ▼         │
           ┌─────────────┐    ┌─────────────┐  ┌───────────┐  │
           │ MongoDB     │    │ Redis       │  │ BullMQ    │  │
           │ Primary DB  │    │ Caching,    │  │ Queue     │  │
           │ (Users,     │    │ Presence,   │  │ Producer  │  │
           │ Messages)   │    │ Socket Pub  │  └─────┬─────┘  │
           └─────────────┘    └─────────────┘        │        │
                                                     ▼        │
                                             ┌─────────────┐  │
                                             │ Integration │  │
                                             │ Workers     │  │
                                             └─────────────┘  │
                                                              ▼
                                                     ┌─────────────────┐
                                                     │ Mediasoup C++   │
                                                     │ SFU Workers     │
                                                     └─────────────────┘
```

#### Request Flow Breakdown:
1. **REST Request Flow**: Client → Express Gateway → Auth/RateLimit Middleware → Controller → Service Layer → MongoDB / Redis → JSON Response.
2. **Real-Time Messaging Flow**: Client → Socket.IO → Express Socket Server → Optimistic Broadcast to Socket Room → In-Memory Buffer (3s) → MongoDB Bulk Batch Write.
3. **Video Calling Flow**: Client A & B → WebSocket Signaling (SDP Offer/Answer & ICE Candidates) → Mediasoup Router → C++ Worker Process → Direct SRTP/UDP media transport between Clients and SFU.
4. **GitHub Integration Flow**: GitHub Webhook → Express Gateway (HMAC-SHA256 Verification) → `integration:ingest` Queue → BullMQ Worker Process (`BaseAdapter`) → MongoDB / Redis → Socket Broadcast to Channel Room.
5. **AI Vector Flow**: User Message → Background Queue → Embedding API (1,536-dim vector) → Pinecone Vector Index → Groq Llama-3 → Socket Stream back to Client.

---

### Q0.4: What part did you personally implement?
**Answer**:
I architected and implemented the entire end-to-end platform, with specific focus on:
- Designing the dual **Mesh vs Mediasoup SFU WebRTC pipeline** and dynamic worker load-balancer.
- Implementing the **BullMQ 4-queue integration pipeline** with timing-safe HMAC validation.
- Building the **Argon2id + Passkeys (WebAuthn)** zero-trust authentication and refresh token rotation with family reuse invalidation.
- Engineering the **Socket.IO scaling layer with Redis adapter** and 3-minute Connection State Recovery.

---

### Q0.5: What were the hardest technical problems, scalability bottlenecks, and security challenges?
1. **Hardest Technical Problem**: Preventing real-time WebSocket event-loop degradation when receiving bursty GitHub webhooks. Solved by decoupling ingestion via a BullMQ 4-queue architecture (`ingest`, `process`, `deliver`, `retry`).
2. **Biggest Scalability Bottleneck**: WebRTC mesh topology collapsing browser CPU and network bandwidth beyond 4 participants. Solved by transitioning to a Mediasoup SFU architecture using C++ multi-process workers and simulcast (3 spatial layers).
3. **Biggest Security Challenge**: Securing integration credentials (GitHub PATs, webhooks) and preventing token theft. Solved using AES-256-GCM authenticated encryption for tokens and implementing refresh token family lineage with automatic compromise invalidation.

---

### Q0.6: What happens if core components go down? (Failure Matrix)
- **If Redis goes down**: Socket.IO multi-node broadcasting degrades to local node broadcasting; BullMQ background job processing pauses; presence fallbacks to direct MongoDB heartbeat queries.
- **If MongoDB goes down**: Read/write REST endpoints return HTTP 503; real-time socket events continue broadcasting optimistically in-memory for connected clients, but buffer flushing fails and enters local disk backup.
- **If WebSocket server crashes**: Load balancer re-routes clients to healthy nodes. Socket.IO Connection State Recovery reconnects within 3 minutes and replays missed buffered events seamlessly.
- **If a Worker crashes**: BullMQ job lock expires after `stalledInterval`; another worker picks up the unacknowledged job (At-Least-Once delivery).
- **If Mediasoup C++ worker crashes**: The `MediasoupManager` process receives a `died` event from the sub-process, immediately spawns a replacement worker, and forces clients to re-negotiate media transports.
- **If Groq / Pinecone is unavailable**: AI smart-replies and semantic search gracefully fallback to classic MongoDB `$text` regex keyword search without affecting core chat delivery.

---

## 🏗️ Section 1: Architecture Deep Dive

### Q1.1: Is your architecture a monolith, modular monolith, or microservices? Why this choice?
**Answer**:
Pulse is a **Modular Monolith with Microservices-Oriented Boundaries**.

#### Why Not Pure Microservices?
1. **Network Overhead & Latency**: Inter-service REST/gRPC calls add network hops (10–30ms per hop) across authentication, user profiles, and chat message routing.
2. **Operational Complexity**: Managing separate Docker containers, Kubernetes deployments, service meshes (Istio), and distributed tracing for early-stage development introduces high DevOps overhead.
3. **Data Consistency**: Pure microservices enforce Database-Per-Service, requiring complex distributed transactions (2PC or Saga).

#### Why Not a Simple Monolith?
A unstructured monolith bundles media processing (Mediasoup C++ RTP loops) and CPU-bound queue operations into Node's single-threaded event loop, leading to socket dropping under high compute loads.

#### Why Modular Monolith?
Pulse isolates logical domains inside clean module boundaries (`server/src/modules/chat`, `auth`, `webrtc`, `integrations`) sharing single database connections while executing heavy compute (BullMQ workers, Mediasoup C++ binaries) in isolated sub-processes/containers.

---

### Q1.2: What are your logical services vs physical deployments?
- **Logical Services**:
  - `AuthService`: Authentication, Argon2id, WebAuthn, JWT issuance.
  - `ChatService`: Room management, optimistic messaging, message buffering.
  - `IntegrationService`: Webhook receiving, HMAC validation, adapter normalization.
  - `MediaService`: WebRTC signaling, Mediasoup worker lifecycle, transport management.
  - `SearchService`: Embedding generation, Pinecone indexing, Llama-3 prompt execution.
- **Physical Deployments**:
  - **Gateway & Socket Server Instance**: Express + Socket.IO server (scalable horizontally).
  - **Async Worker Instance**: Node.js process executing BullMQ queue consumers.
  - **Mediasoup SFU Process**: Native C++ worker binaries managed via IPC sockets.
  - **MongoDB Atlas Cluster**: Managed primary database.
  - **Redis Managed Cluster**: Caching, Pub/Sub, and Queue backend.

---

### Q1.3: Where is your API Gateway and what are its responsibilities?
**Answer**:
The API Gateway is built in Express (`server/src/app.js`). It acts as the single ingress point for all client traffic.

**Responsibilities**:
1. **SSL/TLS Termination**: Handled at load balancer / gateway level.
2. **Authentication & Authorization**: Decodes JWT headers and populates `req.user`.
3. **Global Rate Limiting**: Enforces IP/Token bucket thresholds via Redis (`express-rate-limit`).
4. **Request Tracing**: Injects `x-request-id` into `AsyncLocalStorage` context.
5. **Body Sanitization & Validation**: Prevents XSS (`xss-clean`) and NoSQL injection (`express-mongo-sanitize`).
6. **Routing**: Dispatches traffic to specific module controllers.

---

### Q1.4: Why are Redis and BullMQ separated from request processing?
**Answer**:
Processing external webhooks (e.g. GitHub event containing 50 PR commits) synchronously inside the Express request-response loop exposes the system to external third-party latency. If GitHub sends 1,000 requests simultaneously, synchronous DB writes and notification dispatches would starve Node's Event Loop, causing socket heartbeat drops (`pingTimeout`) for active chat users.

By placing Redis and BullMQ between receiving the webhook and processing it:
1. Express returns an instant `HTTP 202 Accepted` (<10ms).
2. The payload is pushed to `integration:ingest` queue in Redis.
3. Background worker threads process jobs asynchronously without blocking socket threads.

---

### Q1.5: How would you scale this architecture horizontally vs vertically?
- **Horizontal Scaling**:
  - **Express API / Socket Servers**: Deploy multiple stateless containers behind an NGINX / ALB load balancer with sticky sessions enabled (required for Socket.IO HTTP polling handshake). Nodes synchronize socket broadcasts via Redis Pub/Sub adapter.
  - **BullMQ Workers**: Add container replicas pulling from the same Redis queue. BullMQ automatically manages atomic job locks.
- **Vertical Scaling**:
  - **Mediasoup SFU**: Mediasoup cannot run across multiple machines for a single router room without inter-router pipe transports. Vertical scaling (adding CPU cores) allows spawning more C++ worker processes (1 worker per CPU core).

---

### Q1.6: How would you introduce Kafka later, and why BullMQ over Kafka now?
#### Why BullMQ Now?
- **Lower Operational Overhead**: Runs on top of existing Redis infrastructure without requiring Zookeeper or KRaft clusters.
- **Advanced Delayed Jobs & Retries**: Built-in support for job delayed execution, exponential backoff, rate-limited queues, and parent-child job dependencies.
- **Ideal Throughput**: Benchmarked at ~1,200 webhooks/sec on modest hardware, easily surpassing current requirements.

#### Where Kafka Becomes Preferable (>100,000 events/sec):
When event retention and replayability are mandatory (e.g. event sourcing audit logs).

#### Migration Strategy:
1. Replace BullMQ queue producers with Kafka Topic Producers.
2. Publish raw events to `github-webhooks-topic` partitioned by `repository_id`.
3. Consumer groups consume events sequentially, guaranteeing strict partition ordering.

---

### Q1.7: How would you implement Distributed Transactions and the Saga Pattern in Pulse?
**Answer**:
In a fully distributed microservices architecture, actions like **"User Deletes Account"** require updates across User Service, Message Service, Storage Service, and Vector DB. Since MongoDB transactions cannot cross service boundaries, we use an **Orchestrated Saga Pattern**:

```
[GDPR Orchestrator]
       │
       ├─── 1. Execute: Delete MongoDB User ────────► (Success)
       ├─── 2. Execute: Delete S3 Upload Files ──────► (Success)
       ├─── 3. Execute: Delete Pinecone Vectors ─────► (FAILS!)
       │
       ▼ (Trigger Compensating Transactions in Reverse)
       ├─── Compensate 2: Restore S3 Upload Files
       └─── Compensate 1: Re-instate User Record (or mark DELETION_FAILED)
```

1. **Orchestrator**: A dedicated BullMQ queue (`gdpr-cascade-queue`).
2. **Compensating Actions**: Every step defines a forward operation and an explicit rollback operation (e.g. `deleteVector` → `restoreVectorArchive`).

---

### Q1.8: What is a Circuit Breaker and where would you add one?
**Answer**:
A Circuit Breaker stops cascading failures when a downstream dependency (e.g., Groq AI API or Pinecone) is failing or timing out.

#### Circuit States:
1. **Closed**: Normal operations. Requests pass through.
2. **Open**: Error threshold exceeded (e.g., 50% failures over 10 seconds). Fast-fails requests instantly without making network calls.
3. **Half-Open**: After a cooldown timer, sends canary requests to check if downstream service recovered.

```javascript
// Circuit Breaker implementation for Groq API
const Opossum = require('opossum');

const options = {
  timeout: 3000, // 3 seconds timeout
  errorThresholdPercentage: 50,
  resetTimeout: 10000 // 10s before Half-Open
};

const breaker = new Opossum(callGroqApi, options);
breaker.fallback(() => ({ reply: "AI assistant is currently offline." }));
```

---

### Q1.9: How do you implement Backpressure in Pulse?
**Answer**:
Backpressure prevents fast producers from overwhelming slow consumers.
1. **Socket.IO Backpressure**: When client network drops, `socket.bufferedAmount` grows. Server monitors socket write buffer drain before sending next video frame/message block.
2. **BullMQ Queue Backpressure**: Workers configure `concurrency` limits (e.g., max 10 concurrent jobs per worker) and use Redis rate-limiters (`limiter: { max: 1000, duration: 5000 }`) to avoid exceeding external API limits (e.g. GitHub rate limits).
