# 📊 Pulse Platform Scalability & Load Benchmark Report

**Target URL:** `http://localhost:5000/`  
**Test Mode:** `STRESS`  
**SLO Constraints:** Error Rate ≤ 1%, p95 Latency ≤ 500ms

| Concurrency | Total Requests | Throughput (RPS) | Avg Latency | p50 | p95 | p99 | Error Rate | SLA Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 20 | 500 | 950.6 req/s | 19.56ms | 17.00ms | 39.93ms | 45.82ms | 0.00% | ✅ PASS |
| 100 | 1000 | 1194.7 req/s | 73.49ms | 42.96ms | 227.14ms | 315.00ms | 0.00% | ✅ PASS |
| 250 | 1500 | 1376.1 req/s | 168.04ms | 82.47ms | 926.54ms | 1062.65ms | 0.00% | ❌ FAIL |
| 500 | 2000 | 1648.8 req/s | 252.48ms | 126.30ms | 1088.77ms | 1146.79ms | 7.20% | ❌ FAIL |
| 1000 | 3000 | 1604.3 req/s | 468.54ms | 348.59ms | 1228.78ms | 1700.43ms | 22.67% | ❌ FAIL |
| 2000 | 4000 | 942.5 req/s | 1732.64ms | 1834.57ms | 3465.09ms | 3573.15ms | 0.00% | ❌ FAIL |

---
### ⚠️ Breaking Point Detected
The system degraded or exceeded SLO boundaries at **250 concurrent connections** (1376.1 RPS, p95: 926.54ms, Error Rate: 0.00%).
