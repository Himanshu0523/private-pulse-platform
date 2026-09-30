# Module 08 — GDPR Compliance, Load Testing, React & DevOps Deployment

> **Covered Question Sections**: 23 (GDPR Compliance Cascade), 24 (Performance Benchmarks & Load Testing), 25 & 26 (Node.js Event Loop & JS Internals), 27 & 28 (React Query & Socket Integration), 31 (OAuth Integrations), 35 (Observability) & 36–38 (Deployment, Docker & Kubernetes)

---

## ⚖️ Section 23: GDPR 11-Step Cascade Deletion Pipeline

### Q23.1: Explain the 11-Step Idempotent Cascade Deletion Pipeline.
When a user requests account deletion under GDPR Right to Erasure:

```
[GDPR Deletion Request] ──► Enqueue Job to BullMQ (gdpr:delete-user)
                                   │
                                   ├──  1. Revoke Redis Sessions & Active JWT Tokens
                                   ├──  2. Anonymize/Delete User MongoDB Document
                                   ├──  3. Cascade Delete Messages or Anonymize Author Name
                                   ├──  4. Delete File Attachments from AWS S3 Bucket
                                   ├──  5. Delete Vector Embeddings from Pinecone Index
                                   ├──  6. Delete Workspace & Channel Memberships
                                   ├──  7. Revoke Encrypted Integration Credentials (OAuth Tokens)
                                   ├──  8. Delete Call History Logs & Mediasoup Session Records
                                   ├──  9. Clear Push Notification Subscriptions
                                   ├── 10. Write Anonymized Compliance Audit Entry (Retention Compliance)
                                   └── 11. Dispatch Deletion Confirmation Email via Worker
```

#### Making Deletion Idempotent:
If deletion fails at step 5 due to network error, worker retries the job. Every step executes idempotently:
`await pineconeIndex.deleteMany({ userId: user._id })` returns success even if vectors were already deleted on previous attempt!

---

## ⚡ Section 24: Performance & Load Testing Benchmarks

### Q24.1: How did you test performance and what are your exact load testing metrics?
Pulse performance was validated using **Artillery** (for WebSocket concurrency) and **k6** (for REST throughput).

#### Verified Production Benchmarks:
1. **WebSocket Concurrency**: Tested 1,500 simultaneous active connections emitting heartbeats and room messages.
   - **Broadcast Latency**: P50 < 12ms, **P95 < 35ms**, P99 < 65ms.
2. **Webhook Ingestion Pipeline**: Ingested **~1,200 webhooks/sec** with zero dropped jobs using BullMQ 4-queue processing.
3. **REST API Throughput**: Sustained **850+ Requests Per Second (RPS)** under load on modest cloud hardware (2 vCPU, 4GB RAM).
4. **WebRTC SFU Capacity**: Mediasoup C++ worker handled **50+ concurrent video streams** per worker core without frame drop or CPU throttling.

#### Latency Percentiles (Why P95 over Average?):
Average latency disguises severe tail degradation. If 99 requests take 10ms and 1 request takes 10,000ms, average latency is ~109ms (looks okay), but 1 out of 100 users experiences a 10-second hang! P95 measures the threshold below which 95% of requests fall, accurately representing user experience.

---

## ⚙️ Section 25 & 26: Node.js Internals & Modern JavaScript

### Q25.1: Explain the Node.js Event Loop Phases.
Node.js is single-threaded for JavaScript execution, relying on **libuv** C library for asynchronous non-blocking I/O polling.

```
┌────────────────────────────────────────┐
│             timers phase               │ ──► setTimeout(), setInterval()
└──────────────────┬─────────────────────┘
                   ▼
┌────────────────────────────────────────┐
│          pending I/O phase             │ ──► Deferred I/O callbacks
└──────────────────┬─────────────────────┘
                   ▼
┌────────────────────────────────────────┐
│           idle, prepare phase          │ ──► Internal node usage
└──────────────────┬─────────────────────┘
                   ▼
┌────────────────────────────────────────┐
│               poll phase               │ ──► Retrieves new I/O events (Network, DB)
└──────────────────┬─────────────────────┘
                   ▼
┌────────────────────────────────────────┐
│              check phase               │ ──► setImmediate() callbacks
└──────────────────┬─────────────────────┘
                   ▼
┌────────────────────────────────────────┐
│             close callbacks            │ ──► socket.on('close')
└────────────────────────────────────────┘
```
*Microtasks (`process.nextTick()` and `Promise.then()`) execute IMMEDIATELY after current phase completes, before moving to next event loop phase!*

---

## ⚛️ Section 27 & 28: React Frontend & Real-Time Syncing

### Q27.1: How do React Query and Socket.IO synchronize without race conditions?
When receiving a real-time message via Socket.IO, updating state requires coordinating with React Query's cached server state:

```javascript
// client/src/hooks/useChatSocket.js
useEffect(() => {
  socket.on('message:new', (newMessage) => {
    // Optimistically update React Query cache without fetching REST!
    queryClient.setQueryData(['messages', newMessage.channelId], (oldData) => {
      if (!oldData) return { pages: [[newMessage]], pageParams: [] };
      
      // Prevent Duplicate Message Key Injection
      const exists = oldData.pages.some(page => page.some(m => m._id === newMessage._id));
      if (exists) return oldData;

      return {
        ...oldData,
        pages: [[newMessage, ...oldData.pages[0]], ...oldData.pages.slice(1)]
      };
    });
  });

  return () => socket.off('message:new');
}, [channelId, queryClient]);
```

---

## ☁️ Section 36–38: Deployment, Docker & Kubernetes

### Q36.1: Explain Production Deployment Topology & Dockerization.

```
                  ┌──────────────────────────────┐
                  │ Vercel CDN (React Static UI) │
                  └──────────────┬───────────────┘
                                 │ HTTPS / WSS Traffic
                                 ▼
                  ┌──────────────────────────────┐
                  │ NGINX / Cloud Load Balancer  │
                  │ (Sticky Sessions Cookie)     │
                  └──────────────┬───────────────┘
                                 │
            ┌────────────────────┴────────────────────┐
            ▼                                         ▼
┌───────────────────────────────┐         ┌───────────────────────────────┐
│ Container 1 (Render / VPS)    │         │ Container 2 (Render / VPS)    │
│ Node.js Express Gateway       │         │ Node.js Express Gateway       │
│ Socket.IO Server              │         │ Socket.IO Server              │
│ Mediasoup C++ Workers         │         │ Mediasoup C++ Workers         │
└───────────┬───────────────────┘         └───────────┬───────────────────┘
            │                                         │
            └────────────────────┬────────────────────┘
                                 ▼
                  ┌──────────────────────────────┐
                  │ Managed Redis Cluster        │
                  │ Managed MongoDB Atlas        │
                  └──────────────────────────────┘
```

#### Why Container Statelessness is Required:
Containers must maintain zero persistent disk state so cloud orchestrators (Kubernetes / Render) can terminate, replace, or autoscale nodes dynamically without data loss. Persistent state is offloaded entirely to MongoDB, Redis, and S3.
