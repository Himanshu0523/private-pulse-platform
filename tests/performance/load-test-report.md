# Pulse Platform — Deep Feature Load Test Report
Generated on: 2026-10-09T01:54:26.688Z
Target: http://localhost:5000
Total Execution Time: 1.66s

## 1. Feature-by-Feature Performance Metrics

| Feature | Operations | Success Rate | Avg Latency | p95 Latency | p99 Latency | SLA Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth: CSRF Token** | 100 | 100.0% | 18.95ms | 38.49ms | 49.8ms | ✅ PASSED |
| **Auth: Registration** | 100 | 100.0% | 33.06ms | 66.81ms | 85.82ms | ✅ PASSED |
| **Auth: Login** | 100 | 100.0% | 24.8ms | 45.9ms | 49.37ms | ✅ PASSED |
| **Messaging: Conversations** | 100 | 100.0% | 29.63ms | 85.91ms | 115.25ms | ✅ PASSED |
| **Messaging: History** | 100 | 100.0% | 23.44ms | 37.76ms | 40.26ms | ✅ PASSED |
| **Workspace: Catalog** | 100 | 100.0% | 36.19ms | 72.07ms | 189.77ms | ✅ PASSED |
| **Realtime: Socket.IO** | 200 | 100.0% | 5.28ms | 16ms | 17ms | ✅ PASSED |

## 2. Realtime Engine Throughput
- **Socket.IO Handshakes Throughput**: 3030.3 conn/sec
- **Socket.IO Error Rate**: 0.00%
