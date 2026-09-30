# Module 09 — System Design, Failure Matrix, Trade-offs & Live Coding

> **Covered Question Sections**: 29–34 (Advanced Architecture & File Uploads), 39 (System Design Questions), 40 ("What-If" Complete Failure Matrix), 41 (Engineering Trade-off Matrix), 42 (Live Coding Implementations) & 43–44 (Behavioral & Resume Cross-Questioning)

---

## 💥 Section 40: The "What-If..." Master Failure Matrix

| Scenario | Immediate Impact | System Mitigation / Self-Healing Mechanism |
| :--- | :--- | :--- |
| **Redis Crashes** | Pub/Sub broadcasts fail; BullMQ queues pause; presence turns offline. | Local Socket broadcasting continues on isolated nodes. App attempts auto-reconnect to Redis Sentinel replica. |
| **MongoDB Crashes** | REST APIs return 503 Service Unavailable. Write buffer accumulates in memory. | Messages stay in memory buffer for up to 300s. Once MongoDB recovers, buffer flushes without losing messages. |
| **Mediasoup Worker Dies** | Active WebRTC video feeds in target worker freeze. | `MediasoupManager` catches process `died` event, spawns replacement worker, and client reconnects transport. |
| **Groq API Times Out** | AI smart replies and summary generation hang. | Circuit breaker opens after 50% failures over 10s. UI falls back to standard message search gracefully. |
| **Pinecone Down** | Vector semantic search unavailable. | Search service automatically falls back to MongoDB `$text` regex keyword matching. |
| **Stolen Refresh Token Reused** | Attacker attempts to mint new access token using old refresh token. | **Token Family Lineage Detection** catches reuse, revokes all tokens in family, and invalidates session in Redis. |
| **GitHub Webhook Replay Attack** | Attacker re-sends recorded valid webhook payload. | Worker checks Redis key `processed:event:${X-GitHub-Delivery}`. If exists, drops duplicate processing instantly. |
| **Worker Crashes Mid-Job** | BullMQ job processing stops abruptly. | Job lock expires (`stalledInterval: 30000ms`); another worker picks up job from queue (At-Least-Once delivery). |

---

## ⚖️ Section 41: Engineering Trade-off Matrix

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       ENGINEERING TRADE-OFF MATRIX                          │
├─────────────────┬─────────────────────────┬─────────────────────────────────┤
│ Option A        │ Option B                │ Pulse Choice & Justification    │
├─────────────────┼─────────────────────────┼─────────────────────────────────┤
│ WebRTC Mesh     │ Mediasoup SFU           │ Mediasoup SFU chosen for group  │
│                 │                         │ calls; Mesh limited to 1:1.     │
├─────────────────┼─────────────────────────┼─────────────────────────────────┤
│ MongoDB         │ PostgreSQL              │ MongoDB chosen for flexible     │
│                 │                         │ document schema (attachments).  │
├─────────────────┼─────────────────────────┼─────────────────────────────────┤
│ BullMQ          │ Apache Kafka            │ BullMQ chosen for lower ops     │
│                 │                         │ overhead & delayed retries.     │
├─────────────────┼─────────────────────────┼─────────────────────────────────┤
│ Argon2id        │ bcrypt                  │ Argon2id chosen for GPU memory  │
│                 │                         │ hardness & PHC winner status.   │
├─────────────────┼─────────────────────────┼─────────────────────────────────┤
│ Pinecone        │ PostgreSQL pgvector     │ Pinecone chosen for managed     │
│                 │                         │ serverless scaling & metadata.  │
└─────────────────┴─────────────────────────┴─────────────────────────────────┘
```

---

## 💻 Section 42: Live Coding Implementations (Battle-Tested Solutions)

### 1. Implement Retry with Exponential Backoff & Jitter
```javascript
/**
 * Executes an async function with exponential backoff and randomized jitter.
 */
async function retryWithBackoff(fn, retries = 5, delay = 1000, backoffFactor = 2) {
  try {
    return await fn();
  } catch (error) {
    if (retries <= 0) throw error;
    
    // Add 20% randomized jitter to prevent thundering herd
    const jitter = delay * 0.2 * Math.random();
    const nextDelay = (delay * backoffFactor) + jitter;
    
    console.warn(`[Retry] Retrying operation in ${Math.round(nextDelay)}ms... (${retries} attempts left)`);
    await new Promise(res => setTimeout(res, nextDelay));
    
    return retryWithBackoff(fn, retries - 1, nextDelay, backoffFactor);
  }
}
```

---

### 2. Implement an In-Memory LRU Cache with $O(1)$ Time Complexity
```javascript
class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.cache = new Map(); // Map preserves insertion order!
  }

  get(key) {
    if (!this.cache.has(key)) return -1;
    
    const value = this.cache.get(key);
    // Refresh item position by re-inserting
    this.cache.delete(key);
    this.cache.set(key, value);
    return value;
  }

  put(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.capacity) {
      // Evict oldest item (first key in map iterator)
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }
    this.cache.set(key, value);
  }
}
```

---

### 3. Implement a Sliding Window Token Bucket Rate Limiter
```javascript
class RateLimiter {
  constructor(limit, windowMs) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.requests = new Map(); // IP -> Array of Timestamps
  }

  isAllowed(ip) {
    const now = Date.now();
    const windowStart = now - this.windowMs;

    let timestamps = this.requests.get(ip) || [];
    // Filter out timestamps older than sliding window
    timestamps = timestamps.filter(ts => ts > windowStart);

    if (timestamps.length < this.limit) {
      timestamps.push(now);
      this.requests.set(ip, timestamps);
      return true;
    }

    return false; // Rate limit exceeded!
  }
}
```

---

### 4. Custom Typed EventEmitter Implementation
```javascript
class CustomEventEmitter {
  constructor() {
    this.events = new Map();
  }

  on(event, listener) {
    if (!this.events.has(event)) {
      this.events.set(event, []);
    }
    this.events.get(event).push(listener);
    return () => this.off(event, listener); // Unsubscribe helper
  }

  off(event, listenerToRemove) {
    if (!this.events.has(event)) return;
    const filtered = this.events.get(event).filter(l => l !== listenerToRemove);
    this.events.set(event, filtered);
  }

  emit(event, ...args) {
    if (!this.events.has(event)) return;
    this.events.get(event).forEach(listener => listener(...args));
  }
}
```

---

## 🗣️ Section 43 & 44: Behavioral & Resume Cross-Questioning

### Q44.1: Why MongoDB in Pulse but PostgreSQL in other projects?
- **Pulse Context**: Pulse messaging schemas require storing diverse integration attachments (GitHub PR cards, code snippets, Sentry error trace JSONs). MongoDB's flexible BSON document model allows storing varied payload schemas without executing expensive SQL table alter migrations.
- **Relational Context**: For e-commerce or financial applications requiring strict ACID transactions across foreign keys (Order -> Payment -> Inventory), PostgreSQL's relational schema and strict foreign key constraints are superior.

### Q44.2: Compare Kafka vs BullMQ based on your hands-on experience.
- **BullMQ**: Lightweight, built on top of Redis. Outstanding for job scheduling, delayed retries, and task queues in Node.js applications under 5,000 jobs/sec.
- **Kafka**: Distributed commit log. High throughput (>500,000 events/sec), persistent event retention, partitioned consumer groups. Better for enterprise data streaming and event sourcing.
