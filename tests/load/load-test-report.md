# 📊 Pulse Platform Scalability & Load Benchmark Report

**Target URL:** `http://localhost:5000/`  
**Test Mode:** `STRESS`  
**SLO Constraints:** Error Rate ≤ 1%, p95 Latency ≤ 500ms

| Concurrency | Total Requests | Throughput (RPS) | Avg Latency | p50 | p95 | p99 | Error Rate | SLA Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 20 | 500 | 2336.4 req/s | 7.83ms | 7.50ms | 10.25ms | 14.51ms | 100.00% | ❌ FAIL |
| 100 | 1000 | 3067.5 req/s | 31.91ms | 31.81ms | 34.71ms | 38.64ms | 100.00% | ❌ FAIL |
| 250 | 1500 | 3061.2 req/s | 79.95ms | 81.69ms | 91.17ms | 99.20ms | 100.00% | ❌ FAIL |
| 500 | 2000 | 3048.8 req/s | 157.73ms | 152.02ms | 191.09ms | 241.00ms | 100.00% | ❌ FAIL |
| 1000 | 3000 | 3337.0 req/s | 284.41ms | 282.76ms | 386.19ms | 394.85ms | 100.00% | ❌ FAIL |
| 2000 | 4000 | 3231.0 req/s | 572.71ms | 572.46ms | 778.43ms | 788.82ms | 100.00% | ❌ FAIL |

---
### ⚠️ Breaking Point Detected
The system degraded or exceeded SLO boundaries at **20 concurrent connections** (2336.4 RPS, p95: 10.25ms, Error Rate: 100.00%).
