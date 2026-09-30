# Pulse-Platform — Master Interview Guide & Attack Tree

> **Welcome to the Pulse-Platform Master Interview Preparation Suite.**
> This repository contains battle-tested, 3-to-5 levels deep technical responses, code-backed architectural explanations, failure mode analyses, trade-off matrices, and live coding solutions for the **Pulse-Platform** codebase.

---

## 📚 Master Table of Contents

| File Name | Description & Covered Question Sections |
| :--- | :--- |
| **[00-MASTER-INDEX-AND-ATTACK-TREE.md](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/interviews/00-MASTER-INDEX-AND-ATTACK-TREE.md)** | Navigation index, 7-dimension answer framework, Top 30 non-negotiables, Interviewer Attack Tree diagram. |
| **[01-PROJECT-INTRO-AND-ARCHITECTURE.md](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/interviews/01-PROJECT-INTRO-AND-ARCHITECTURE.md)** | **Sections 0 & 1**: Project elevator pitch, Architecture overview, Monolith vs Microservices, Gateway pattern, Redis layer, SPOFs, Scaling, gRPC, Distributed transactions (Saga), Circuit breakers & Backpressure. |
| **[02-REST-API-AND-EXPRESS.md](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/interviews/02-REST-API-AND-EXPRESS.md)** | **Section 2**: Express Gateway, HTTP semantics & status codes, Request validation & sanitization, Security defenses (NoSQLi, XSS, CSRF, CORS), Controller/Service split, `x-request-id` tracing & `AsyncLocalStorage`. |
| **[03-REALTIME-WEBSOCKET-AND-SOCKETIO.md](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/interviews/03-REALTIME-WEBSOCKET-AND-SOCKETIO.md)** | **Sections 3 & 4**: Polling-first upgrade, Socket auth & expiry, Horizontal scaling via Redis Adapter & Sticky Sessions, Room patterns (`user:{id}`), Connection State Recovery (3-min replay buffer), Optimistic message broadcast, 3-sec buffer & MongoDB batch inserts. |
| **[04-REDIS-AND-BULLMQ-ASYNC-PROCESSING.md](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/interviews/04-REDIS-AND-BULLMQ-ASYNC-PROCESSING.md)** | **Sections 5, 6 & 7**: Redis data structures & presence TTL, Caching patterns & stampede prevention, BullMQ 4-queue design (`ingest`, `process`, `deliver`, `retry`), GitHub Webhook HMAC-SHA256 verification (timing-safe comparison), `BaseAdapter` pattern. |
| **[05-SECURITY-AUTH-WEBAUTHN-AND-AES-GCM.md](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/interviews/05-SECURITY-AUTH-WEBAUTHN-AND-AES-GCM.md)** | **Sections 8–13**: Argon2id vs bcrypt, JWT & Refresh Token Rotation with family reuse invalidation, WebAuthn/Passkeys (FIDO2 challenge flow), TOTP 2FA, HIBP 5-char SHA-1 k-anonymity, AES-256-GCM authenticated credential encryption. |
| **[06-WEBRTC-MESH-SFU-AND-MEDIASOUP.md](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/interviews/06-WEBRTC-MESH-SFU-AND-MEDIASOUP.md)** | **Sections 14–17**: WebRTC signaling, SDP, ICE, STUN/TURN, Mesh vs SFU vs MCU trade-offs, Mediasoup C++ Workers (Routers, Transports, Producers, Consumers), Simulcast 3-spatial layers, Adaptive bitrate, Worker crash recovery & cleanup. |
| **[07-DATABASE-PINECONE-VECTOR-SEARCH-AND-AI.md](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/interviews/07-DATABASE-PINECONE-VECTOR-SEARCH-AND-AI.md)** | **Sections 18–22**: MongoDB schema design, indexes & aggregations, Dual-write & Outbox pattern, Pinecone semantic search & Cosine similarity, Groq/Llama-3 integration, Prompt injection defenses, Multi-tenant RAG architecture. |
| **[08-GDPR-PERFORMANCE-NODEJS-REACT-AND-DEPLOYMENT.md](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/interviews/08-GDPR-PERFORMANCE-NODEJS-REACT-AND-DEPLOYMENT.md)** | **Sections 23, 24, 25, 26, 27, 28, 31, 35, 36, 37, 38**: 11-step GDPR cascade deletion, Artillery & k6 benchmarks (1,500 conn, <35ms, 1,200 webhooks/sec), Node.js Event Loop, React Query & Socket state syncing, GitHub OAuth, Vercel/Render/Docker/K8s deployment. |
| **[09-SYSTEM-DESIGN-FAILURES-TRADEOFFS-AND-CODING.md](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/interviews/09-SYSTEM-DESIGN-FAILURES-TRADEOFFS-AND-CODING.md)** | **Sections 29, 30, 32–46**: System Design (WhatsApp, WebRTC conferencing, Notification fan-out), Complete "What-If" failure matrix, Engineering Trade-Off Matrix, Live Coding solutions (EventEmitter, LRU Cache, Rate Limiter, Retry), Behavioral & Resume Cross-Questioning. |

---

## 🎯 The 7-Dimension Response Framework

For **every single technology** mentioned in Pulse-Platform, your answer should follow this structure to survive deep interviewer drilling:

```
┌─────────────────────────────────────────────────────────┐
│ 1. WHAT IT IS        → Concise 1-sentence technical definition │
│ 2. WHY CHOSEN        → Concrete problem it solves in Pulse    │
│ 3. HOW IT WORKS      → Code flow & internal mechanisms        │
│ 4. ALTERNATIVES      → Why not X? (e.g. BullMQ vs Kafka)     │
│ 5. HOW IT SCALES     → Horizontal/Vertical scaling strategy   │
│ 6. FAILURE MODES     → What happens when it crashes? Recovery │
│ 7. TRADE-OFFS & 10X  → Bottlenecks & redesign at 10x/100x scale│
└─────────────────────────────────────────────────────────┘
```

---

## ⚔️ The Interviewer Attack Tree

Here is how a senior engineer or engineering manager will navigate your project during an interview:

```mermaid
graph TD
    A["Project Intro: Tell me about Pulse-Platform"] --> B["Architecture & System Boundaries"]
    B --> C1["Real-Time Messaging Engine"]
    B --> C2["Background Processing & Webhooks"]
    B --> C3["WebRTC Video Infrastructure"]
    B --> C4["Security & Authentication"]
    B --> C5["Database & Vector AI"]

    %% Realtime Branch
    C1 --> D1["Socket.IO & HTTP Polling Fallback"]
    D1 --> E1["Redis Adapter & Multi-Node Pub/Sub"]
    E1 --> F1["Connection State Recovery (3-Min Buffer)"]
    F1 --> G1["Optimistic Broadcast + 3s Write Buffer -> MongoDB"]

    %% Worker Branch
    C2 --> D2["GitHub Webhook Ingestion (HMAC-SHA256)"]
    D2 --> E2["BullMQ 4-Queue Pipeline (Ingest/Process/Deliver/Retry)"]
    E2 --> F2["Pluggable BaseAdapter Pattern"]
    F2 --> G2["Exponential Backoff & Dead Letter Queue (DLQ)"]

    %% WebRTC Branch
    C3 --> D3["Mesh vs SFU Trade-off"]
    D3 --> E3["Mediasoup C++ Workers & Multi-process IPC"]
    E3 --> F3["Simulcast (3 Spatial Layers + Adaptive Bitrate)"]
    F3 --> G3["Least-Loaded Worker Selection & Port Cleanup"]

    %% Security Branch
    C4 --> D4["Argon2id + Passkeys (WebAuthn FIDO2)"]
    D4 --> E4["JWT + Refresh Token Family Lineage & Reuse Revocation"]
    E4 --> F4["AES-256-GCM Credential Encryption & Key Rotation"]
    F4 --> G4["HIBP 5-Char SHA-1 Prefix K-Anonymity"]

    %% Database & AI Branch
    C5 --> D5["MongoDB Aggregations & Compound Indexes"]
    D5 --> E5["Pinecone Hybrid Semantic Vector Search"]
    E5 --> F5["Groq / Llama-3 RAG Prompt Budgeting"]
    F5 --> G5["11-Step GDPR Cascade Deletion Pipeline"]
```

---

## 🔥 Top 30 Non-Negotiable Interview Answers (Quick Cheat Sheet)

1. **Pulse Elevator Pitch**: "Pulse is an enterprise-grade real-time collaboration platform supporting ultra-low latency messaging (<35ms at 1,500 active connections), multi-party video conferencing via Mediasoup SFU, BullMQ-backed webhook ingestion (~1,200 webhooks/sec), vector search with Pinecone/Groq, and zero-trust auth (Argon2id, WebAuthn passkeys, AES-256-GCM encrypted credentials)."
2. **Architecture Choice**: Modular monolith with microservices-oriented domain boundaries (Gateway, Real-time engine, Async Workers, Mediasoup C++ media processes). Avoids premature microservices deployment complexity while isolating heavy compute.
3. **Socket.IO Scaling**: In-memory sockets do not span processes. We use `@socket.io/redis-adapter` for Pub/Sub event distribution across nodes, with sticky sessions configured on the load balancer for HTTP polling handshakes.
4. **Connection State Recovery**: Sockets store missed events in a 3-minute sliding memory window. On short drops, the client reconnects with its `sessionId` and `offset`, replaying buffered events. If recovery fails, React Query invalidates and refetches via REST.
5. **Message Buffer & Durability**: Optimistic Socket.IO broadcast provides instant UI delivery. Messages hit a 3-second in-memory buffer before MongoDB batch insertion. On graceful shutdown, buffer flushes. (At 10x scale, replaced by Redis Streams / Kafka for zero data loss).
6. **BullMQ 4-Queue Pipeline**: Decouples incoming requests from execution: `integration:ingest` (raw payload) → `process` (normalization) → `deliver` (socket/db dispatch) → `retry` (exponential backoff & DLQ).
7. **HMAC Webhook Verification**: `X-Hub-Signature-256` computed over raw request buffer using SHA-256. Verified using `crypto.timingSafeEqual` to prevent timing side-channel attacks.
8. **Pluggable BaseAdapter Pattern**: Standardizes integrations into `validateConfig`, `authenticate`, `normalizeEvent`, and `executeAction`. Adding Slack or Jira requires implementing `BaseAdapter` without altering core pipelines.
9. **Argon2id Password Hashing**: Winner of Password Hashing Competition. Resistant to GPU/ASIC brute-force due to memory hardness (`m=65536`, `t=3`, `p=4`). Transparently upgrades legacy bcrypt hashes on login.
10. **Refresh Token Lineage & Reuse Detection**: Refresh tokens form a linked parent-child chain in Redis (`familyId`). If an attacker reuses a rotated refresh token, the system detects a breach and invalidates the entire token family immediately.
11. **WebAuthn / Passkeys**: Asymmetric FIDO2 challenge-response authentication. Server sends random challenge; authenticator signs challenge using device TPM/Secure Enclave private key. Zero server secret leakage and 100% phishing resistant.
12. **HIBP K-Anonymity**: User password hashed with SHA-1. Only first 5 characters sent to Have I Been Pwned API. API returns all matching hash suffixes; server checks locally. Password never leaves client/server boundary.
13. **AES-256-GCM Encryption**: Authenticated Symmetric Encryption for integration tokens. Uses unique 96-bit IV and 128-bit authentication tag per record. Prevents ciphertext tampering.
14. **WebRTC Mesh vs SFU**: Mesh requires $N \times (N-1)$ connections (collapses CPU/upload at $>4$ users). SFU (Mediasoup) receives 1 upload per participant and routes streams to downstream receivers without decoding video.
15. **Mediasoup C++ Workers**: Node.js spawns C++ worker sub-processes. Worker handles RTP/RTCP packet parsing, DTLS encryption, and SRTP forwarding outside the single-threaded V8 event loop.
16. **Simulcast**: Publisher sends 3 spatial resolution layers (low 180p, mid 360p, high 720p/1080p). Mediasoup dynamically routes layer based on receiver bandwidth and grid layout.
17. **Least-Loaded Worker Selection**: `MediasoupManager` tracks worker CPU usage and active Routers, assigning new calls to the worker with the lowest workload.
18. **MongoDB Aggregations**: Uses `$match` -> `$sort` -> `$skip` -> `$limit` pipelines. Utilizes compound index `(conversationId: 1, createdAt: -1)` for index-covered query execution.
19. **Cursor Pagination vs Offset**: Chat pagination uses cursor (`_id < lastSeenId`) instead of `skip(N)`. `skip(N)` degrades to $O(N)$ scanning; cursor pagination leverages B-Tree index lookup in $O(\log N)$.
20. **Outbox Pattern for Dual-Writes**: Solves state mismatch between DB write and Redis/Socket event publish. Write payload to DB `Outbox` table in same transaction, then background tailer publishes to Redis.
21. **Pinecone Vector Search**: Converts messages to 1,536-dim OpenAI/Groq embeddings. Performs Cosine Similarity search with metadata filters (`workspaceId`, `channelId`, `senderId`).
22. **RAG Architecture**: User query -> Embedding -> Pinecone top-K retrieval -> Metadata authorization filter -> Construct Llama-3 prompt window -> Stream response via Groq.
23. **11-Step GDPR Cascade Deletion**: Deletes user data across MongoDB, Redis sessions, Pinecone embeddings, S3 uploads, webhook rules, call logs, notifications, and compliance audit entries idempotently.
24. **Load Testing Benchmarks**: Tested with Artillery and k6. Achieved 1,500 active WebSocket connections under 35ms latency, 1,200 webhooks/sec, and 850+ REST RPS.
25. **Node.js Event Loop**: Single-threaded main loop (Phases: Timers, Pending I/O, Idle/Prepare, Poll, Check, Close). Offloads heavy tasks to `libuv` worker pool (4 default threads) or C++ sub-processes.
26. **`AsyncLocalStorage` Context Tracing**: Thread-local storage equivalent in Node. Stores `x-request-id` across async call chains without passing request context explicitly through every service function.
27. **React Query & Socket Syncing**: Socket events update React Query cache optimistically (`queryClient.setQueryData`). On socket disconnect/recovery failure, React Query invalidates cache and triggers REST refetch.
28. **Zero-Knowledge Blind Search**: Client encrypts search terms before sending. Server queries blind index hashes without decrypting message content.
29. **GitHub OAuth Flow**: User redirected to GitHub -> Callback with `code` -> Gateway exchanges code for access token -> Token encrypted with AES-256-GCM and saved -> User session created.
30. **SPOF Elimination**: Single Points of Failure mitigated via MongoDB Replica Sets (auto primary election), Redis Sentinel/Cluster, stateless Express horizontal scaling, and Mediasoup worker auto-respawn.
