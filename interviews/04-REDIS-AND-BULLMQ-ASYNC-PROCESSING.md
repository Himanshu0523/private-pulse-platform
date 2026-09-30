# Module 04 — Redis, BullMQ Queue Pipeline & Webhook Integrations

> **Covered Question Sections**: 5 (Redis Infrastructure), 6 (BullMQ & Background Processing) & 7 (GitHub Webhook Integration & Adapter Pattern)

---

## 🔴 Section 5: Redis Core & Caching Infrastructure

### Q5.1: What are all the uses of Redis in Pulse?
Redis serves 5 distinct architectural responsibilities in Pulse:
1. **Socket.IO Cross-Node Adapter**: `@socket.io/redis-adapter` utilizes Redis Pub/Sub channels to broadcast real-time events across multiple horizontal application nodes.
2. **User Presence & Heartbeats**: Fast memory storage for online status (`presence:${userId}`) backed by Key Expiration (TTL).
3. **BullMQ Background Task Backend**: Stores queue jobs, atomic job locks, delayed jobs, and rate limits.
4. **Session Management & Refresh Token Lineage**: Stores session metadata and token family revision trees for security invalidation.
5. **API Caching Layer**: Caches hot user profiles and channel metadata with TTL invalidation to reduce MongoDB query load.

---

### Q5.2: How does User Presence and Offline Detection work using Redis TTL?
**Answer**:
1. **Heartbeat Emission**: Connected clients emit a `presence:heartbeat` socket ping every 30 seconds.
2. **Redis TTL Storage**: Server sets key in Redis with a 45-second TTL:
   `SET presence:user:usr_123 "online" EX 45`
3. **Active Status Query**: Checking if user is online is a fast $O(1)$ `EXISTS presence:user:usr_123` query.
4. **Graceful Disconnect**: When client closes tab, server catches socket disconnect and instantly deletes `presence:user:usr_123`, emitting `presence:update` (offline) to workspace rooms.
5. **Abrupt Disconnect (Power Loss / Tunnel)**: If client drops without emitting disconnect, heartbeat stops. After 45 seconds, Redis expires the key automatically. Redis **Keyspace Notifications** (`__keyevent@0__:expired`) fire an expiration event, triggering server to notify workspace users of offline transition.

---

### Q5.3: Explain Cache Stampede, Penetration, Avalanche, and how Pulse mitigates them.

#### 1. Cache Stampede (Thundering Herd)
Occurs when a high-traffic cached item (e.g. workspace metadata) expires. Hundreds of concurrent requests miss cache simultaneously, hitting MongoDB at once and crashing DB.
- **Pulse Defense**: **Mutex Locking / Single-Flight Pattern**. The first request acquiring a Redis lock (`SETNX lock:workspace:123 1 EX 5`) queries MongoDB and repopulates cache; trailing requests wait for lock release and read newly cached data.

#### 2. Cache Penetration
Attacker queries non-existent IDs (`GET /api/users/fake_id_9999`). Requests bypass cache and hit DB repeatedly.
- **Pulse Defense**: **Cache Null Results with short TTL** (`SET user:fake_id_9999 "null" EX 60`) or use **Bloom Filters** to check if ID exists prior to querying.

#### 3. Cache Avalanche
Many cached keys expire at the exact same time, shifting massive traffic to MongoDB.
- **Pulse Defense**: Add **Random Jitter** to TTLs (e.g. `TTL = 3600s + Math.floor(Math.random() * 300)`).

---

## 🐂 Section 6: BullMQ Architecture & Background Processing

### Q6.1: Explain the 4-Queue Pipeline in Pulse.

```
Incoming Webhook (GitHub)
           │
           ▼
┌──────────────────────┐      ┌──────────────────────┐      ┌──────────────────────┐
│  integration:ingest  ├─────►│ integration:process  ├─────►│ integration:deliver  │
│  (Raw Payload Capture│      │  (Validate & Adapt   │      │  (Store Mongo & Emit │
│  Accepted <10ms)     │      │   Normalize Event)   │      │   Socket Event)      │
└──────────────────────┘      └──────────┬───────────┘      └──────────────────────┘
                                         │ (If failure occurs)
                                         ▼
                              ┌──────────────────────┐
                              │  integration:retry   │
                              │  (Exponential Backoff│
                              │   & Dead Letter Queue│
                              └──────────────────────┘
```

1. **`integration:ingest`**: Express Gateway receives raw webhook payload, performs fast signature check, enqueues payload, and returns `HTTP 202 Accepted` (<10ms).
2. **`integration:process`**: Worker validates integration config, resolves `BaseAdapter`, normalizes raw GitHub JSON into unified Pulse event schema (`EVENT_PULL_REQUEST_OPENED`).
3. **`integration:deliver`**: Saves normalized event to MongoDB, dispatches socket notifications to target workspace channel room (`channel:dev-pr`).
4. **`integration:retry`**: Handles temporary network errors with exponential backoff. If max retries fail, moves job to Dead-Letter Queue (DLQ).

---

### Q6.2: How does BullMQ achieve At-Least-Once Delivery and Job Locking?
**Answer**:
BullMQ uses **Redis Lua Scripts** to manage atomic job state transitions (`wait` -> `active` -> `completed` / `failed`).
- When a worker picks up a job, it places a **Job Lock** in Redis (`lock:job:id`) with a lock renewal heartbeat.
- If worker crashes (OOM / process crash), heartbeat stops. BullMQ's `Stalled Check` mechanism detects expired lock, moves job back to `wait` state, and re-assigns job to another worker instance.
- **Requirement for Idempotent Consumers**: Because jobs can be processed again after a worker crash, downstream worker handlers must be idempotent (e.g. check if webhook `X-GitHub-Delivery` GUID was already processed in MongoDB).

---

### Q6.3: How do Exponential Backoff and Dead-Letter Queues (DLQ) work?

```javascript
// server/src/queues/integrationQueues.js
const integrationProcessQueue = new Queue('integration:process', {
  connection: redisConfig,
  defaultJobOptions: {
    attempts: 5, // Retry up to 5 times
    backoff: {
      type: 'exponential',
      delay: 2000 // Delays: 2s, 4s, 8s, 16s, 32s
    },
    removeOnComplete: true,
    removeOnFail: false // Retain failed jobs in DLQ state for inspection
  }
});
```
If a job fails 5 consecutive attempts (e.g. target channel was deleted or database down), BullMQ shifts the job to `failed` state (Dead-Letter Queue). Operations teams inspect DLQ jobs via admin dashboard (`Bull-Board`) and manually trigger re-processing.

---

## 🐙 Section 7: GitHub Webhook Integration & Adapter Pattern

### Q7.1: How do you verify GitHub Webhook Signatures using HMAC-SHA256?

#### Why Signature Verification?
Attacker can send fake HTTP `POST` requests to `/api/v1/integrations/webhook/github` imitating GitHub PR events.

#### Verification Algorithm:
1. GitHub signs body using a shared secret and transmits signature header: `X-Hub-Signature-256: sha256=a1b2c3...`
2. Server calculates HMAC-SHA256 signature using raw request body buffer.
3. Server compares calculated signature with header signature using `crypto.timingSafeEqual`.

```javascript
// server/src/middleware/verifyGithubHmac.middleware.js
const crypto = require('crypto');

const verifyGithubHmac = (req, res, next) => {
  const signature = req.headers['x-hub-signature-256'];
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  if (!signature) {
    return res.status(401).json({ error: 'Missing HMAC signature header' });
  }

  // MUST use raw un-parsed request buffer!
  const hmac = crypto.createHmac('sha256', secret);
  const digest = Buffer.from('sha256=' + hmac.update(req.rawBody).digest('hex'), 'utf8');
  const checksum = Buffer.from(signature, 'utf8');

  if (checksum.length !== digest.length || !crypto.timingSafeEqual(checksum, digest)) {
    return res.status(403).json({ error: 'Invalid HMAC signature' });
  }

  next();
};
```

#### Why `crypto.timingSafeEqual` over `===`?
Standard string equality `===` returns `false` on the *first mismatched character*, exposing a **Timing Attack Side-Channel**. Attackers measure microsecond execution variations to guess the correct signature character-by-character. `timingSafeEqual` executes in constant time regardless of match failure position.

---

### Q7.2: Explain the Pluggable `BaseAdapter` Pattern.
To support multiple integrations (GitHub, Sentry, Jira, Slack) without writing repetitive `if/else` spaghetti code, Pulse uses the **Object-Oriented Adapter Pattern**:

```javascript
// server/src/integrations/core/BaseAdapter.js
class BaseAdapter {
  constructor(config) {
    this.config = config;
  }

  validateConfig() {
    throw new Error('validateConfig() must be implemented');
  }

  normalizeEvent(rawPayload, headers) {
    throw new Error('normalizeEvent() must be implemented');
  }

  executeAction(normalizedEvent) {
    throw new Error('executeAction() must be implemented');
  }
}

// GitHub implementation extending BaseAdapter
class GithubAdapter extends BaseAdapter {
  normalizeEvent(rawPayload, headers) {
    const eventType = headers['x-github-event'];
    if (eventType === 'pull_request') {
      return {
        type: 'PULL_REQUEST',
        title: rawPayload.pull_request.title,
        url: rawPayload.pull_request.html_url,
        author: rawPayload.pull_request.user.login,
        action: rawPayload.action
      };
    }
    // ...
  }
}
```

Adding Sentry requires simply inheriting `BaseAdapter` and registering `SentryAdapter` in `IntegrationRegistry`. Core ingestion pipelines remain untouched!
