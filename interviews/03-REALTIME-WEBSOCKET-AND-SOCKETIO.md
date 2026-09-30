# Module 03 — Real-Time Engine: WebSocket, Socket.IO & Chat Delivery

> **Covered Question Sections**: 3 (WebSocket / Socket.IO Fundamentals & Scaling) & 4 (Chat / Messaging System Architecture)

---

## ⚡ Section 3: WebSocket & Socket.IO Architecture

### Q3.1: WebSocket vs HTTP, Polling, SSE, and Socket.IO. Why Polling-First Transport?

#### Protocol Comparison Matrix

| Feature | HTTP Short Polling | HTTP Long Polling | Server-Sent Events (SSE) | Raw WebSockets | Socket.IO |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Direction** | Half-Duplex (Request/Response) | Half-Duplex | Unidirectional (Server → Client) | Full-Duplex (Bidirectional) | Full-Duplex + Transport Fallbacks |
| **Overhead** | Very High (Headers on every poll) | High | Low | Extremely Low (2–10 byte frame header) | Minimal framing + event wrapper |
| **Latency** | High ($1\text{s} - 5\text{s}$) | Medium ($100\text{ms} - 500\text{ms}$) | Low (<50ms) | Ultra-Low (<10ms) | Ultra-Low (<10ms) |
| **Reconnection** | N/A | Manual | Automatic | Manual | Built-in Auto-reconnect & State Recovery |
| **Multiplexing** | ❌ No | ❌ No | ❌ No | Manual implementation | Native Namespaces & Rooms |

#### Why Polling-First Transport (`transports: ['polling', 'websocket']`)?
1. **Corporate Firewall & Proxy Compatibility**: Many enterprise firewalls, antivirus proxies, and strict load balancers block immediate WebSocket UPGRADE HTTP headers (`101 Switching Protocols`).
2. **Seamless Connection Establishment**: Polling initializes an Engine.IO session over normal HTTP `GET/POST`. Once established, Engine.IO attempts a sideband WebSocket upgrade in the background. If successful, it smoothly upgrades transport without dropping data.

```
Client                                  Server
  │─── HTTP GET /socket.io/?trans=polling ──►│ (Handshake & Session ID assigned)
  │◄── HTTP 200 OK (sid: "xyz123") ──────────│
  │                                          │
  │─── WS Connect w/ sid "xyz123" ──────────►│ (Background Upgrade Attempt)
  │◄── WS 101 Switching Protocols ───────────│ (Successfully Upgraded to WebSocket!)
```

---

### Q3.2: How does Socket Authentication work, and how do you handle JWT expiry on an active socket connection?
**Answer**:
1. **Initial Handshake Authorization**: The client passes the JWT access token in the `auth` payload during socket initialization:
```javascript
const socket = io('https://pulse.app', {
  auth: { token: `Bearer ${accessToken}` }
});
```
2. **Server Middleware Validation**:
```javascript
// server/src/socket/index.js
io.use((socket, next) => {
  const token = socket.handshake.auth.token?.split(' ')[1];
  if (!token) return next(new Error('Authentication token missing'));
  
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded; // Attach user context (userId, workspaceIds)
    next();
  } catch (err) {
    next(new Error('Unauthorized: Invalid or expired token'));
  }
});
```

#### Handling JWT Expiry on Active Socket Connections:
Stateless JWT tokens expire (e.g. after 15 minutes). However, forcing a socket disconnect upon JWT expiration degrades UX during continuous chat.
- **Pulse Strategy**: The socket connection remains active as long as the TCP connection persists. However, **privileged event triggers** (e.g. `message:send`, `room:join`) execute an in-flight token expiry check or validate a background session key stored in Redis (`session:active:${userId}`).
- If the refresh token family is revoked via REST (e.g., user clicked "Logout Everywhere"), Redis publishes a `user:revoke` event. Socket nodes receive this via Redis Pub/Sub and forcefully disconnect all sockets tied to `socket.user.id`.

---

### Q3.3: How do you scale Socket.IO horizontally across multiple server instances?

#### The Multi-Node Problem:
If User A is connected to Node 1 and User B is connected to Node 2, Node 1 cannot send an event directly to User B using local process memory (`io.to(userB_socketId).emit(...)`).

```
  User A (Node 1)                            User B (Node 2)
       │                                          │
       ▼                                          ▼
┌──────────────┐   Redis Pub/Sub Channel   ┌──────────────┐
│ Socket Node 1├──────────────────────────►│ Socket Node 2│
└──────────────┘                           └──────────────┘
```

#### Pulse Solution:
1. **Redis Adapter (`@socket.io/redis-adapter`)**:
   When Node 1 executes `io.to('room:dev-team').emit('message:new', data)`, the Redis Adapter publishes the event payload to a Redis Pub/Sub channel. All connected Socket.IO nodes subscribe to this channel and deliver the event to any matching locally connected clients.
2. **Sticky Sessions (Load Balancer Requirement)**:
   During the HTTP polling phase, consecutive polling requests must hit the *same* physical node until transport upgrades to WebSocket. Load balancers (NGINX/HAProxy) enforce sticky sessions using IP Hash or `cookie: SERVERID`.

---

### Q3.4: How do Socket.IO Rooms work and why use `user:{userId}` rooms?
**Answer**:
Rooms are server-only constructs inside Socket.IO memory mapping sockets to identifier strings.
- When a socket connects, Pulse automatically joins it to its personal room: `socket.join(`user:${socket.user.id}`);`.
- **Multi-Tab / Multi-Device Sync**: If a user opens 5 browser tabs, all 5 sockets join `user:usr_999`. Broadcasting a notification to `io.to('user:usr_999').emit('notification:new')` instantly updates all 5 tabs across all server nodes without tracking individual socket IDs!

---

### Q3.5: Explain Socket.IO Connection State Recovery (The 3-Minute Window).
**Answer**:
When a user briefly loses connectivity (tunnel, Wi-Fi switch):
1. **Server Missed-Event Buffer**: Socket.IO maintains an in-memory sliding buffer of events emitted to rooms along with an incrementing `offset` ID.
2. **Client Reconnect**: Client reconnects within 3 minutes, presenting its `pid` (process ID) and `offset`.
3. **Replay**: Server verifies state recovery window (`maxDisconnectionDuration: 180000ms`), replays missed events sequentially, and restores room memberships seamlessly.
4. **Fallback on Failure**: If disconnection exceeds 3 minutes or server restarted, recovery fails (`socket.recovered === false`). The client client-side listener triggers React Query to invalidate all message caches and re-fetch clean REST state.

---

## 💬 Section 4: Chat & Messaging System Architecture

### Q4.1: Explain the complete end-to-end Message Send Flow in Pulse.

```
Client (User A)         Socket Gateway Node        Redis Adapter        Client (User B)      MongoDB Bulk Buffer
   │                         │                          │                      │                     │
   │─── 1. message:send ────►│                          │                      │                     │
   │    (Optimistic UI)      │                          │                      │                     │
   │                         │── 2. Redis Pub/Sub ─────►│                      │                     │
   │                         │                          │── 3. Socket Emit ───►│                     │
   │                         │                                                 │                     │
   │                         │── 4. Push to Write Buffer (In-Memory Array) ──────────────────────────►│
   │                         │                                                                       │ (Flushes every 3s
   │                         │◄─ 5. Bulk Insert Write Confirmation ──────────────────────────────────│  or 100 items)
```

1. **Optimistic UI Update**: User A types message and clicks send. React UI immediately appends message with `status: 'sending'` and a temporary UUID `clientMsgId`.
2. **Socket Emission**: Client emits `message:send` containing payload and `clientMsgId`.
3. **Server Validation**: Server checks channel authorization and attaches server timestamp + Mongo `_id`.
4. **Optimistic Socket Broadcast**: Server immediately emits `message:new` to room `channel:dev-general` via Redis Adapter. Connected users see message in <35ms.
5. **In-Memory Write Buffer**: The server pushes the raw message document into a 3-second in-memory batch write array.
6. **MongoDB Batch Flush**: Every 3 seconds (or when array reaches 100 items), `Message.insertMany(buffer)` executes a single database round-trip, dramatically reducing MongoDB IOPS.
7. **ACK Response**: Server emits `message:ack` back to sender containing `clientMsgId` and permanent Mongo `_id`. Client updates UI state to `status: 'delivered'`.

---

### Q4.2: What is the message loss weakness of the 3-second buffer, and how would you make messaging 100% durable?

#### Current Buffer Weakness:
If the Socket.IO node physically crashes (e.g. `kill -9` or server power loss) during the 3-second window *before* flushing to MongoDB, un-flushed messages in the in-memory array will be lost, even though clients saw them broadcasted!

#### 100% Durable Solution (Redis Streams / WAL):
To achieve zero data loss:
1. Replace in-memory array with **Redis Streams** (`XADD channel:messages * payload`).
2. Redis writes to append-only file (AOF) on disk with `fsync=everysec`.
3. Background workers consume stream messages (`XREADGROUP`) and write to MongoDB in batches, acknowledging stream offsets (`XACK`) only *after* successful MongoDB write.

---

### Q4.3: How do you guarantee Message Ordering and prevent duplicate retries (Idempotency)?
- **Message Ordering**: Messages maintain a strictly increasing timestamp and monotonically increasing sequence ID per channel (`seq`). UI sorts messages by `createdAt` ASC, `seq` ASC.
- **Idempotency via `clientMsgId`**:
  If Client A sends a message and doesn't receive `message:ack` due to network flicker, it retries `message:send` with the *same* `clientMsgId`.
  The server checks Redis cache (`EXISTS msg:idempotency:${clientMsgId}`). If key exists, it drops the duplicate MongoDB write and simply re-emits `message:ack`.

---

### Q4.4: Cursor Pagination vs Offset Pagination for Chat History.
Pulse uses **Cursor-based Pagination** (`_id < cursor`).

```javascript
// server/src/services/chat.service.js
const fetchMessageHistory = async (channelId, limit = 50, cursor) => {
  const query = { channelId };
  if (cursor) {
    query._id = { $lt: new mongoose.Types.ObjectId(cursor) };
  }

  return await Message.find(query)
    .sort({ _id: -1 }) // Descending (latest first)
    .limit(limit)
    .populate('senderId', 'name avatar');
};
```

#### Why Cursor over Offset (`skip(N)`)?
1. **Performance**: `skip(10000)` forces MongoDB to scan 10,000 index keys before returning 50 ($O(N)$ complexity). Cursor lookup directly seeks the B-Tree index at `cursor` value ($O(\log N)$ complexity).
2. **Consistency under Concurrent Writes**: If 5 new messages arrive while a user is reading page 1, `skip(50)` on page 2 will return duplicated items from page 1. Cursor pagination remains strictly stable regardless of real-time inserts.

---

### Q4.5: What is Zero-Knowledge Blind Search for Encrypted Messages?
For end-to-end encrypted or private workspace channels:
1. The server must not see cleartext message content.
2. **Blind Indexing**: Client computes HMAC deterministic hashes of individual search keywords using a secret key known only to workspace members: `blindIndex = HMAC-SHA256(keyword, workspaceSecret)`.
3. Client attaches `blindIndexes: [hash1, hash2]` to the encrypted payload.
4. When searching for "budget", client computes `HMAC-SHA256("budget", workspaceSecret)` and sends the hash query. MongoDB searches hash matches without server ever learning cleartext words!
