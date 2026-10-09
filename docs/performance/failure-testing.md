# Failure Modes & Resilience Testing

This document details how the Pulse Platform behaves during infrastructure failures, network partitions, and cascading load scenarios.

---

## 1. Failure Modes & Mitigations

| Failure Scenario | Impact | System Response & Mitigation | Verified By |
| :--- | :--- | :--- | :--- |
| **Realtime Gateway Node Crash** | Active WebSocket connections on that node drop | Clients trigger automatic exponential backoff reconnection; NGINX redirects to healthy nodes; Redis presence updates on next heartbeat. | [`server/tests/multiInstanceHorizontalScaling.test.js`](../../server/tests/multiInstanceHorizontalScaling.test.js) |
| **Redis Temporary Disconnection** | Pub/Sub broadcasts and cross-node presence pause | Sockets fall back to single-instance local broadcasting; automatic reconnect loop re-attaches `@socket.io/redis-adapter` upon recovery. | Redis Client Reconnect Handler |
| **Database Primary Failover** | Writes to MongoDB pause for 2–5 seconds | Secondary is elected Primary via Raft consensus; read queries continue uninterrupted via `readPreference=secondaryPreferred`. | MongoDB Driver Retryable Writes |
| **High Concurrency Rate Spikes** | Burst of abusive traffic hits API | Distributed Redis sliding window returns `HTTP 429 Too Many Requests`, shielding application event loop and database connections. | [`tests/performance/http/auth.js`](../../tests/performance/http/auth.js) |

---

## 2. Automated Multi-Instance Verification

To reproduce and verify multi-instance behavior across separate logical instances:

```bash
# Execute multi-instance horizontal scaling integration tests
npm test -- server/tests/multiInstanceHorizontalScaling.test.js
```
