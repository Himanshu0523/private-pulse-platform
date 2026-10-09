# Pulse Platform — Capacity Estimates & Performance Methodology

This document outlines the performance benchmarks, architectural limits, and mathematical capacity projections for the Pulse Chat Platform.

---

## 1. Capacity Status & Proof Matrix

We categorize all performance and scalability claims using five explicit rigor tiers:

| Label | Definition | Verification Standard |
| :--- | :--- | :--- |
| **`[Implemented]`** | The code exists in the repository | Clean architecture & buildable modules |
| **`[Tested]`** | An automated reproducible test covers it | `npm test` or `npm run test:multi-instance` passes 100% |
| **`[Measured]`** | Real numbers obtained from a documented workload | Published raw run in `tests/performance/load-test-report.md` |
| **`[Projected]`** | An estimate calculated from stated hardware & network assumptions | Stated math model & resource bounds |
| **`[Target]`** | A future architectural goal not yet demonstrated | Long-term roadmap SLA |

---

## 2. Status Breakdown Across Properties

### Core Systems & Features

- **Domain-Driven Modular Architecture**: `[Implemented]`
  - 18 decoupled domain modules in `server/src/modules/` with isolated routers, controllers, services, and repositories.
- **Cross-Instance State Coordination**: `[Implemented]` | `[Tested]`
  - Multi-instance distributed locking (`Redlock`), distributed token-bucket rate limiting, and cache consistency verified in `server/tests/multiInstanceHorizontalScaling.test.js` (39 suites, 196 tests passing).
- **Socket.IO Real-time Gateway with Redis Adapter**: `[Implemented]` | `[Tested]` | `[Measured]`
  - Dedicated gateway utilizing `@socket.io/redis-adapter`.
  - **Measured**: 200 concurrent Socket.IO handshakes completed in 0.07s at **2,777 handshakes/sec** with **p95 latency of 8.0ms** and **0 dropped connections** on local development environment (Node.js 20, single instance).
- **HTTP REST Feature Endpoints (Auth, Messaging, Workspaces)**: `[Implemented]` | `[Tested]` | `[Measured]`
  - **Measured**: 100 iterations at 25 concurrency:
    - Auth CSRF: p95 = 30.3ms (100% success)
    - Auth Register & Login: p95 = 51.0ms / 31.6ms
    - Conversations & Message History: p95 = 44.1ms / 23.5ms
    - Workspace Catalog: p95 = 35.0ms
- **Multi-Instance Horizontal Scaling Topology**: `[Implemented]`
  - Dual API nodes + dual Realtime gateways behind NGINX load balancer with sticky sessions defined in `docker-compose.production.yml`.
- **10,000 Concurrent Connected Sockets (CCU)**: `[Projected]`
  - Calculated based on 6–10 `pulse-realtime` gateway instances (1,000–1,600 sockets/node, ~25 KB RAM/connection = ~350 MB RAM per Node.js process).
- **50,000+ Concurrent Connected Users**: `[Target]`
  - Architectural goal requiring multi-node Kubernetes cluster with Redis Cluster (3 shards) and MongoDB Atlas M50 replica set. Not yet demonstrated.

---

## 3. Factors That Affect Capacity

> *"Results are specific to the tested environment. Production capacity depends on the factors below, so numbers should not be extrapolated without re-testing."*

### A. Hardware & Compute
- **CPU Cores & Event Loop**: Node.js single-threaded event loop latency increases with CPU throttling. Heavy serialization (large JSON payloads) delays I/O event processing.
- **RAM Footprint**: Each open WebSocket connection consumes ~20 KB – 30 KB of memory in Socket.IO buffers. 10,000 sockets require ~300 MB of Node.js heap per gateway node.

### B. Workload Shape & Fan-Out
- **Idle vs. Active Chatters**: An idle connection consumes negligible CPU and bandwidth. Active rooms with 1,000+ members chatting create $O(N)$ fan-out broadcasts over Redis Pub/Sub.
- **Message Payload Size**: 500-byte text messages scale orders of magnitude differently than file uploads or rich embeds.

### C. Infrastructure Topology
- **Redis Deployment**: Single Redis 7 instance can handle ~80,000 ops/sec. Beyond 10,000 active concurrent chatters, Redis Cluster or Redis Sentinel is required to avoid Pub/Sub throughput bottlenecks.
- **MongoDB Read/Write Distribution**: Unindexed queries on message history choke the primary. Compound covered indexes (`{ conversationId: 1, createdAt: -1 }`) and `secondaryPreferred` read preferences are required.

### D. OS & Network Limits
- **Open File Descriptors (`nofile`)**: Default Linux `ulimit -n 1024` restricts concurrent sockets to ~1,000. Production host requires `ulimit -n 65535`.
- **TCP Backlog Queue**: `net.core.somaxconn` must be tuned to `32768` to avoid connection drops during sudden traffic spikes.
- **Ephemeral Port Exhaustion**: Load generator and reverse proxies must enable `net.ipv4.tcp_tw_reuse = 1`.

### E. Media SFU (Mediasoup WebRTC)
- Voice (~32 kbps Opus) and Video (~1.5 Mbps Simulcast) traffic consume heavy UDP socket bandwidth and C++ worker CPU cycles. Mediasoup requires 1 dedicated worker per physical CPU core.

---

## 4. How to Reproduce Benchmarks

### Quick Local Feature Benchmark:
```bash
# Start server in development mode
npm run dev:server

# Run the unified performance benchmark suite
npm run test:perf
```

### Multi-Instance Cross-Node Coordination Test:
```bash
# Run multi-instance Jest integration suite
npm test -- server/tests/multiInstanceHorizontalScaling.test.js
```

### Raw Benchmark Reports:
- Results from benchmark runs are automatically generated and formatted at:
  - `tests/performance/load-test-report.md`
