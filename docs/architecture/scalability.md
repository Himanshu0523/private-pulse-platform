# Scalability Architecture & Distributed Runtime

This document details the multi-instance runtime topology and state distribution mechanisms that enable the Pulse Platform to scale horizontally across multiple stateless API nodes, real-time WebSocket gateways, and async workers.

---

## 1. System Topology Overview

```
                                ┌───────────────────────────────────────────────┐
                                │             Client Traffic (Browsers)          │
                                └───────────────────────┬───────────────────────┘
                                                        │
                                                        ▼
                                ┌───────────────────────────────────────────────┐
                                │       Edge NGINX Load Balancer / Ingress       │
                                └───────────────┬───────────────┬───────────────┘
                                                │               │
                              Stateless REST    │               │ Sticky Session (ip_hash)
                             (/api/*, least_conn)               │ (/socket.io/*)
                                                ▼               ▼
                    ┌───────────────────────────────┐   ┌───────────────────────────────┐
                    │     pulse-api Cluster         │   │   pulse-realtime Gateways     │
                    │   (Stateless Node.js Instances│   │ (Dedicated Socket.IO Nodes)   │
                    │   - Express 5 REST Routers    │   │ - Room State in Redis Adapter │
                    │   - JWT / Argon2id / Passkeys │   │ - Presence Heartbeat Sets     │
                    │   - Redis Sliding Rate Limits │   │ - Mediasoup SFU Worker Pool   │
                    └───────────────┬───────────────┘   └───────────────┬───────────────┘
                                    │                                   │
                                    │       ┌───────────────────────────┤
                                    │       │ Redis Pub/Sub Broadcasts  │
                                    ▼       ▼                           │
                    ┌───────────────────────────────────────────────┐   │
                    │         Redis 7.0 Cluster / Master-Replica    │◄──┘
                    │   - Pub/Sub Channel Broadcasts                │
                    │   - Real-time Online Presence Sets            │
                    │   - Distributed Redlock Synchronization       │
                    │   - BullMQ Persistent Queue Broker            │
                    └───────────────────────┬───────────────────────┘
                                            │
                                            ▼
                    ┌───────────────────────────────────────────────┐
                    │          pulse-workers (BullMQ Cluster)       │
                    │   - AI Incident Summarization (Gemini Flash)  │
                    │   - Push Notifications & Email Dispatchers    │
                    │   - Webhook Delivery & File Processing        │
                    └───────────────────────┬───────────────────────┘
                                            │
                                            ▼
                    ┌───────────────────────────────────────────────┐
                    │      MongoDB Atlas Replica Set (Primary/Sec)  │
                    │   - Primary: High-throughput Message Writes   │
                    │   - Secondaries: `secondaryPreferred` Reads   │
                    │   - Compound Covered Indexes                  │
                    └───────────────────────────────────────────────┘
```

---

## 2. Component Interaction & Distributed Contracts

### A. Stateless API Gateway (`pulse-api`)
- **Horizontal Scaling**: Runs 2–8 identical Node.js containers behind NGINX `least_conn` upstream balancing.
- **Stateless Tokens**: Validates JWTs cryptographically; no database lookup is required on hot REST paths.
- **Distributed Rate Limiting**: Employs Redis sliding-window token buckets to defend against brute force uniformly across all API instances.

### B. Stateful Real-time Gateway (`pulse-realtime`)
- **Connection Affinity**: NGINX routes Socket.IO handshakes and upgrades via `ip_hash` to preserve HTTP long-polling and WebSocket handshake continuity.
- **Cross-Instance Event Distribution**: Uses `@socket.io/redis-adapter` so a user connected to `node-1` sending a message to a channel instantly broadcasts to recipients on `node-2`, `node-3`, etc., via Redis Pub/Sub.
- **Distributed Presence**: User heartbeats update Redis sorted sets (`ZADD presence:online <timestamp> <userId>`) with automatic TTL reaping.

### C. Background Worker Tier (`pulse-workers`)
- **Decoupled Execution**: Long-running or third-party I/O (Gemini AI summarization, email dispatching, webhook deliveries) is enqueued onto BullMQ and processed by dedicated worker instances.
- **Zero Event-Loop Starvation**: API and Realtime nodes never block on external HTTP calls or heavy CPU transformations.

### D. Media SFU Isolation (`pulse-media`)
- **C++ Multi-Worker Pool**: Mediasoup runs native C++ child worker processes (1 per physical CPU core).
- **Packet Forwarding**: Incoming RTP streams from publishers are selectively forwarded to consumers without decoding or re-encoding video frames, scaling CPU capacity linearly with available cores.

### E. Data Tier (MongoDB Replica Set & Redis)
- **Read/Write Splitting**: REST endpoints fetching historical messages, channel metadata, or catalog listings query with `readPreference=secondaryPreferred` to reserve the Primary node for write operations.
- **Covered Indexes**: Compound indexes on `{ conversationId: 1, createdAt: -1 }` ensure pagination queries avoid in-memory collection scans.
