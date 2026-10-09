# ⚡ Pulse Performance & Evidence Hub

This directory contains the methodology, raw evidence, capacity calculations, failure tests, and reproducibility guides for the Pulse Platform.

---

## 📑 Evidence Index

| Document | Purpose |
| :--- | :--- |
| **[Benchmark Methodology](benchmark-methodology.md)** | Exact test harness, concurrency parameters, measurement rules, and pass/fail criteria. |
| **[Latest Results](latest-results.md)** | Measured results from the latest benchmark run with commit SHA, hardware specs, and latency percentiles. |
| **[Capacity Model](capacity-model.md)** | Mathematical scaling equations for 10K–50K concurrent users derived from per-instance measurements. |
| **[Failure & Resilience Testing](failure-testing.md)** | Behavior under node crash, Redis reconnection, rate limiting, and network partitioning. |
| **[Capacity Estimates & 5-Tier Rigor](capacity-estimates.md)** | Definitions of `[Implemented]`, `[Tested]`, `[Measured]`, `[Projected]`, and `[Target]`. |

---

## 🎯 Quick Verification Commands

```bash
# 1. Run local feature load test suite (Auth, Messages, Workspaces, Sockets)
npm run test:perf

# 2. Run multi-instance cross-node synchronization suite
npm test -- server/tests/multiInstanceHorizontalScaling.test.js
```
