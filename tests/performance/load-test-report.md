# Pulse Platform — Deep Feature Load Test Report
Generated on: 2026-10-09T03:00:12.958Z
Target: http://localhost:5000
Total Execution Time: 2.37s

## 1. Feature-by-Feature Performance Metrics

| Feature | Operations | Success Rate | Avg Latency | p95 Latency | p99 Latency | SLA Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth: CSRF Token** | 100 | 100.0% | 17.55ms | 30.28ms | 34.73ms | ✅ PASSED |
| **Auth: Registration** | 100 | 30.0% | 185.32ms | 704.6ms | 951.68ms | ❌ FAILED |
| **Auth: Login** | 100 | 0.0% | 65.75ms | 325.78ms | 612.44ms | ❌ FAILED |
| **Messaging: Conversations** | 100 | 0.0% | 18.63ms | 34.07ms | 65.04ms | ✅ PASSED |
| **Messaging: History** | 100 | 0.0% | 13.92ms | 20.36ms | 82.89ms | ✅ PASSED |
| **Workspace: Catalog** | 100 | 0.0% | 17.87ms | 48.25ms | 52.1ms | ✅ PASSED |
| **Realtime: Socket.IO** | 200 | 100.0% | 5.33ms | 11ms | 12ms | ✅ PASSED |

## 2. Realtime Engine Throughput
- **Socket.IO Handshakes Throughput**: 3571.4 conn/sec
- **Socket.IO Error Rate**: 0.00%
