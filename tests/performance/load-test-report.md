# Pulse Platform — Deep Feature Load Test Report
Generated on: 2026-10-09T01:49:47.714Z
Target: http://localhost:5000
Total Execution Time: 10.62s

## 1. Feature-by-Feature Performance Metrics

| Feature | Operations | Success Rate | Avg Latency | p95 Latency | p99 Latency | SLA Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Auth: CSRF Token** | 100 | 100.0% | 114.83ms | 212.35ms | 235.75ms | ✅ PASSED |
| **Auth: Registration** | 100 | 100.0% | 445.56ms | 1549.27ms | 1959.18ms | ✅ PASSED |
| **Auth: Login** | 100 | 85.0% | 186.85ms | 741.06ms | 764.75ms | ❌ FAILED |
| **Messaging: Conversations** | 100 | 0.0% | 127.27ms | 179.89ms | 546.38ms | ✅ PASSED |
| **Messaging: History** | 100 | 0.0% | 113.34ms | 186.79ms | 193.43ms | ✅ PASSED |
| **Workspace: Catalog** | 100 | 0.0% | 114.63ms | 230.98ms | 369.71ms | ✅ PASSED |
| **Realtime: Socket.IO** | 200 | 100.0% | 75.13ms | 123ms | 131ms | ✅ PASSED |

## 2. Realtime Engine Throughput
- **Socket.IO Handshakes Throughput**: 280.9 conn/sec
- **Socket.IO Error Rate**: 0.00%
