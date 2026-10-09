# Pulse Platform — Deep Feature Load Test Report
Generated on: 2026-10-09T02:14:40.265Z
Target: http://localhost:5000
Total Execution Time: 0.99s

## 1. Feature-by-Feature Performance Metrics

| Feature | Operations | Success Rate | Avg Latency | p95 Latency | p99 Latency | SLA Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth: CSRF Token** | 100 | 100.0% | 12.87ms | 27.47ms | 30.91ms | ✅ PASSED |
| **Auth: Registration** | 100 | 100.0% | 21.8ms | 52.45ms | 56.54ms | ✅ PASSED |
| **Auth: Login** | 100 | 100.0% | 18.1ms | 34.39ms | 36.07ms | ✅ PASSED |
| **Messaging: Conversations** | 100 | 100.0% | 19.32ms | 51.85ms | 61.45ms | ✅ PASSED |
| **Messaging: History** | 100 | 100.0% | 13.61ms | 18ms | 20.38ms | ✅ PASSED |
| **Workspace: Catalog** | 100 | 100.0% | 15.57ms | 30.57ms | 58.29ms | ✅ PASSED |
| **Realtime: Socket.IO** | 200 | 100.0% | 3.92ms | 10ms | 11ms | ✅ PASSED |

## 2. Realtime Engine Throughput
- **Socket.IO Handshakes Throughput**: 4000 conn/sec
- **Socket.IO Error Rate**: 0.00%
