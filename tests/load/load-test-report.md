# 📊 Pulse Platform Scalability & Load Benchmark Report

**Target URL:** `http://localhost:5000/`  
**Test Mode:** `STRESS`  
**SLO Constraints:** Error Rate ≤ 1%, p95 Latency ≤ 500ms

| Concurrency | Total Requests | Throughput (RPS) | Avg Latency | p50 | p95 | p99 | Error Rate | SLA Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 20 | 500 | 648.5 req/s | 28.81ms | 27.44ms | 65.89ms | 196.95ms | 0.00% | ✅ PASS |
| 100 | 1000 | 946.1 req/s | 101.13ms | 67.25ms | 306.54ms | 386.87ms | 0.00% | ✅ PASS |
| 250 | 1500 | 1264.8 req/s | 179.39ms | 79.40ms | 782.36ms | 1157.16ms | 0.00% | ❌ FAIL |
| 500 | 2000 | 1170.3 req/s | 326.88ms | 192.45ms | 1562.59ms | 1639.52ms | 9.00% | ❌ FAIL |
| 1000 | 3000 | 1523.6 req/s | 501.91ms | 367.89ms | 1071.43ms | 1564.24ms | 27.00% | ❌ FAIL |
| 2000 | 4000 | 864.3 req/s | 1856.37ms | 1980.66ms | 3794.04ms | 3930.08ms | 0.00% | ❌ FAIL |

---
### ⚠️ Breaking Point Detected
The system degraded or exceeded SLO boundaries at **250 concurrent connections** (1264.8 RPS, p95: 782.36ms, Error Rate: 0.00%).
