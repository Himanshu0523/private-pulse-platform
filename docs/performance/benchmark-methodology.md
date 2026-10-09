# Benchmark Methodology & Measurement Standards

This document establishes the testing protocols, pass/fail thresholds, and measurement criteria used across the Pulse Platform performance test suite.

---

## 1. Test Harness & Workload Generation

All performance benchmarks are driven by the unified test runner in [`tests/performance/runner.js`](../../tests/performance/runner.js) using native Node.js HTTP/WebSocket client wrappers (`TestHttpClient`).

### Execution Parameters:
- **Concurrency**: 20–50 parallel worker promises.
- **Iterations**: 100 iterations per REST feature, 200 iterations for Socket.IO connection handshakes.
- **Client Emulation**: Simulates realistic client behavior including CSRF token preflight fetching, cookie storage, JWT bearer header attachment, and Socket.IO Engine.IO v4 packet handshakes.

---

## 2. Pass/Fail SLA Thresholds

Every test is evaluated against strict predefined Service Level Agreements (SLAs):

| Feature Category | Operation | Pass/Fail Criteria | Strict Failure Accounting |
| :--- | :--- | :--- | :--- |
| **Auth** | CSRF Token Generation | p95 $\le$ 500ms, 0 errors | Any non-200 HTTP code = Fail |
| **Auth** | User Registration | 0 unhandled 500s | HTTP 429 = Throttled Failure |
| **Auth** | Login & Token Issuance | 0 unhandled 500s | HTTP 429 = Throttled Failure |
| **Messaging** | Conversation List Fetch | p95 $\le$ 500ms | HTTP 429 / 500 = Fail |
| **Messaging** | Message History Query | p95 $\le$ 500ms | HTTP 429 / 500 = Fail |
| **Workspaces** | Integration Catalog Query | p95 $\le$ 500ms | HTTP 429 / 500 = Fail |
| **Realtime** | Socket.IO Engine.IO Handshake | p95 $\le$ 100ms, 0 dropped frames | Disconnect / ECONNRESET = Fail |

---

## 3. Strict Rate Limiting (HTTP 429) Rule

To guarantee complete reporting integrity:
- Security rate limiting (`HTTP 429 Too Many Requests`) is **strictly recorded as capacity failure** in throughput metrics when testing a single endpoint under burst concurrency.
- Rate-limited responses are never counted as successful HTTP throughput.

---

## 4. Environment Standardization

Every benchmark report must document:
1. **Commit SHA**: Exact Git commit SHA under test.
2. **Hardware**: Host CPU model, total RAM, OS version, and network interface.
3. **Runtime**: Node.js engine version, MongoDB version, Redis version.
4. **Topology**: Single-instance standalone vs. multi-instance scaled profile (`docker-compose.production.yml`).
