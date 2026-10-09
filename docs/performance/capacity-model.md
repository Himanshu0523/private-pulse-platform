# Mathematical Capacity Model & Scaling Equations

This document presents the theoretical resource model and mathematical capacity calculations used to project horizontal scaling requirements for **10,000 to 50,000+ Concurrent Connected Users (CCU)**.

---

## 1. Mathematical Resource Equations

### A. Memory Footprint per Socket ($M_{total}$)
Each persistent WebSocket connection consumes memory in the Node.js process heap for TCP buffers, Socket.IO client metadata, and room subscriptions:

$$M_{total} = N_{sockets} \times (M_{socket} + M_{buffer}) + M_{base}$$

Where:
- $M_{base} \approx 65 \text{ MB}$ (Node.js + Express baseline heap)
- $M_{socket} \approx 20 \text{ KB}$ (Engine.IO + Socket.IO connection struct)
- $M_{buffer} \approx 5 \text{ KB}$ (Inbound/Outbound packet queue buffers)
- For 1,500 sockets per gateway node: $M_{node} \approx 65\text{MB} + (1500 \times 25\text{KB}) \approx 102.5 \text{ MB}$.

---

### B. Redis Pub/Sub Broadcast Fan-Out ($T_{redis}$)
When a message is sent in a channel with $K$ subscribers distributed across $P$ gateway processes:

$$T_{redis} = R_{messages} \times P_{gateways}$$

Where:
- $R_{messages} = 2,000 \text{ msgs/sec}$ (peak chat throughput)
- $P_{gateways} = 8 \text{ gateway instances}$
- $T_{redis} = 2,000 \times 8 = 16,000 \text{ ops/sec}$ across Redis Pub/Sub.
- Redis 7.0 handles $\sim 80,000 \text{ ops/sec}$ per single thread, indicating ample headroom ($< 25\%$ CPU saturation).

---

## 2. Infrastructure Sizing Matrix

| Target CCU | Gateway Instances (`pulse-realtime`) | API Instances (`pulse-api`) | Worker Nodes (`pulse-workers`) | Redis Specs | MongoDB Specs |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1,000 CCU** | 1 node (2 vCPU, 2GB RAM) | 1 node (2 vCPU, 2GB RAM) | 1 node | Standalone 1GB RAM | Atlas M10 Replica Set |
| **5,000 CCU** | 3 nodes (2 vCPU, 4GB RAM) | 2 nodes (2 vCPU, 4GB RAM) | 2 nodes | Standalone 2GB RAM | Atlas M30 Replica Set |
| **10,000 CCU** | 6–8 nodes (2 vCPU, 4GB RAM) | 4 nodes (2 vCPU, 4GB RAM) | 4 nodes | Cluster / Sentinel 4GB RAM | Atlas M40/M50 Replica Set |
| **50,000 CCU** | 20–30 nodes (Kubernetes HPA) | 12 nodes | 8–12 nodes | 3-Shard Redis Cluster (8GB) | Atlas M60 Dedicated Cluster |
