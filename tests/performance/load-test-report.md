# Pulse Platform — Deep Feature Load Test Report
Generated on: 2026-10-09T02:07:02.901Z
Target: http://localhost:5000
Total Execution Time: 0.92s

## 1. Feature-by-Feature Performance Metrics

| Feature | Operations | Success Rate | Avg Latency | p95 Latency | p99 Latency | SLA Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth: CSRF Token** | 100 | 100.0% | 15.04ms | 26.87ms | 32.48ms | ✅ PASSED |
| **Auth: Registration** | 100 | 100.0% | 19.78ms | 43.8ms | 46.06ms | ✅ PASSED |
| **Auth: Login** | 100 | 100.0% | 15.43ms | 28.75ms | 30.83ms | ✅ PASSED |
| **Messaging: Conversations** | 100 | 100.0% | 17.86ms | 50.09ms | 58.19ms | ✅ PASSED |
| **Messaging: History** | 100 | 100.0% | 13.39ms | 18.05ms | 28.38ms | ✅ PASSED |
| **Workspace: Catalog** | 100 | 100.0% | 14.2ms | 31.91ms | 39.94ms | ✅ PASSED |
| **Realtime: Socket.IO** | 200 | 100.0% | 3.08ms | 10ms | 10ms | ✅ PASSED |

## 2. Realtime Engine Throughput
- **Socket.IO Handshakes Throughput**: 5263.2 conn/sec
- **Socket.IO Error Rate**: 0.00%
