# WebRTC & Scalable Video Calling — Architecture & Pre-Implementation Design Specification

> **Status:** Frozen Architectural Blueprint  
> **Target Platform:** Pulse Chat & Video Calling System (`Pulse-chat-app`)  
> **Primary Technology Stack:** Node.js, Socket.IO, Mediasoup 3.x, Redis, MongoDB, Coturn (TURN/STUN), React (Frontend)

---

## 1. Executive Pre-Implementation Decisions (The 15 Core Answers)

Before writing or refactoring the media layer in Pulse, the following 15 foundational design decisions have been frozen to prevent structural rework:

| # | Question | Decision & Architecture Choice |
|---|----------|--------------------------------|
| **1** | **Max participants per meeting?** | **50 active video/audio participants** per standard room; up to **250 participants** using active speaker viewport pagination (max 9-12 active video streams rendered simultaneously). |
| **2** | **Is SFU default for ALL calls?** | **Yes.** SFU (Mediasoup) is the single uniform topology for 1:1 calls, group calls, and large rooms. |
| **3** | **Are we removing Mesh?** | **Yes.** P2P Mesh is completely eliminated to prevent dual-signaling maintenance overhead, asymmetric NAT issues, and client $O(N^2)$ upload bandwidth degradation. |
| **4** | **Are we using Mediasoup?** | **Yes.** Mediasoup 3.x (C++ worker processes routed via Node.js IPC) is the core SFU engine. |
| **5** | **One room → one Router?** | **Yes.** A `Room` map to exactly one Mediasoup `Router` instance (with `PipeTransport` capability for multi-node expansion). |
| **6** | **How many Workers per SFU node?** | `os.cpus().length - 1` workers per server node (reserving 1 core for Node.js event loop & Socket.IO signaling). |
| **7** | **How do we select the SFU node?** | **Least-loaded selection** based on active Router count, CPU usage, and worker memory pulled from Redis metrics. |
| **8** | **How do we handle TURN/ICE?** | Coturn TURN cluster supporting UDP, TCP, and TURNS (TLS port 443) with ephemeral HMAC-SHA1 short-lived tokens (24h TTL). |
| **9** | **How do we handle reconnect?** | 15s socket disconnect grace window + exponential backoff + WebRTC ICE Restart on media transport state change. |
| **10** | **What if an SFU worker crashes?** | Auto-respawn worker -> emit `sfu-reconnect-needed` to room clients -> client re-initializes transports on a newly assigned Router. |
| **11** | **What goes into Redis vs MongoDB?** | **Redis:** Ephemeral state (room-to-router maps, socket-to-user presence, active transport/producer/consumer IDs, mutex locks). **MongoDB:** Persistent state (Users, Scheduled Meetings, Call logs, Room configurations). |
| **12** | **How to handle multiple signaling instances?** | Node.js signaling cluster load-balanced via NGINX/ALB using `@socket.io/redis-adapter` for cross-instance Pub/Sub messaging. |
| **13** | **Active speaker & subscriptions?** | Mediasoup `AudioLevelObserver` on Router -> client subscribes only to active speaker + top 9-12 visible grid members. Off-screen video consumers are paused (`consumer.pause()`). |
| **14** | **Security & Permission rules?** | Server-side validation on **every** signaling action; JWT auth on socket connection; clients cannot supply arbitrary producer/consumer IDs. |
| **15** | **Deployment target & expected load?** | Docker containers on Cloud VMs (AWS EC2 / GCP Compute) with exposed UDP port ranges (`40000-49999`) and public `announcedIp`. Target: 2,000 concurrent media streams per node. |

---

## 2. Product Requirements & System Boundaries

### Participants & Call Limits
- **1:1 Calls:** Supported via standard SFU topology.
- **Small Group Calls (2–50 users):** Full grid rendering with audio + video for all participants.
- **Large Meetings (50–250 users):** Paginated video grid (max 9–12 video streams) + active speaker prioritization + full audio mixing.
- **Multi-Device / Multi-Tab Support:** Allowed. Each client connection is uniquely identified by `socketId` and `participantId`, scoped under `userId` and `tabId`.

### Feature Scope Matrix
| Feature | Supported | Implementation Detail |
|---------|-----------|----------------------|
| Audio & Camera Video | ✅ Yes | Opus (Audio) + VP8 (Video with Simulcast) |
| Screen Sharing | ✅ Yes | Dedicated high-res, low-framerate producer per participant |
| Device Switching | ✅ Yes | Seamless track replacement (`producer.replaceTrack()`) without WebRTC renegotiation |
| Background Blur / Virtual BG | ✅ Yes | Client-side Canvas / TFJS processing prior to track capture |
| Noise Suppression & Echo Cancellation | ✅ Yes | WebRTC constraints + Opus FEC + DTX |
| Server-Side Call Recording | ✅ Optional Egress | Mediasoup `PlainTransport` -> FFmpeg / GStreamer egress -> AWS S3 / Cloudflare R2 |
| Live Transcription & AI Summary | ✅ Asynchronous Egress | Audio PlainTransport -> Whisper/Gemini streaming worker pipeline (completely decoupled from live WebRTC media forwarding) |

---

## 3. Domain Entity Model & Room Lifecycle

To avoid entity overlap, Pulse strictly separates domain concepts:

```
┌───────────────────────────────────────────────────────────────────┐
│                            Meeting                                │
│ (MongoDB: Scheduled / Historical metadata, Host, Invites, Title)  │
└─────────────────────────────────┬─────────────────────────────────┘
                                  │ 1:1 Live Instantiation
                                  ▼
┌───────────────────────────────────────────────────────────────────┐
│                             Room                                  │
│ (Redis + Memory: Active Realtime Media Session & Router Container)│
└───────────────┬─────────────────┬─────────────────┬───────────────┘
                │                 │                 │
                ▼                 ▼                 ▼
        ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
        │ Participant  │  │ MediaSession │  │ Call Session │
        │ (Socket, Auth│  │ (Transports, │  │ (Signaling,  │
        │  Permissions)│  │  Producers)  │  │  Status Log) │
        └──────────────┘  └──────────────┘  └──────────────┘
```

### Entity Definitions
1. **`Meeting` (MongoDB):** Standard database object representing a scheduled or historic event (title, scheduled time, invitees, settings).
2. **`Room` (Redis + In-Memory):** The live media container bound to a single Mediasoup `Router`. Created when the first participant joins; destroyed when room becomes empty.
3. **`Participant` (In-Memory State):** An authenticated user attached to a specific `socketId` within a `Room`.
4. **`Call` (MongoDB):** Persistent log entry tracking call history (`caller`, `receiver`, `status`, `startTime`, `endTime`, `duration`).

### Lifecycle & Cleanup Rules
- **Room Creation:** Triggered dynamically on `ms:join-room`.
- **Empty Room Inactivity Window:** When participant count drops to `0`, a 120-second grace timer is initiated. If no user rejoins within 120 seconds, the Mediasoup `Router` is closed, and Redis room keys are evicted.
- **Host Disconnect:** Host role auto-transfers to Co-Host or longest-connected participant. If host selects "End Meeting for All", `ms:room-ended` is broadcast and the room is immediately closed.

---

## 4. Authentication & Security Enforcement Matrix

```
Client                             Signaling Server (Socket.IO)              Mediasoup SFU
  │                                           │                                   │
  ├── 1. Connect (WS + JWT Auth Header) ─────►│                                   │
  │                                           ├── Verify JWT Token                │
  │                                           ├── Extract userId & permissions    │
  │                                           │                                   │
  ├── 2. ms:join-room { roomId } ────────────►│                                   │
  │                                           ├── Validate room membership & lock │
  │                                           ├── Get/Create Router ─────────────►│
  │                                           │                                   │
  ├── 3. ms:create-transport ────────────────►│                                   │
  │                                           ├── Generate Transport ID           │
  │                                           ├── Store in socket.data.transports │
  │                                           │                                   │
  ├── 4. ms:produce { kind, rtpParams } ─────►│                                   │
  │                                           ├── Validate produce permission     │
  │                                           ├── Invoke transport.produce() ────►│
```

### Security Directives
1. **Server-Side Validation:** Clients can **never** pass raw `producerId` or `transportId` without server validation. The server stores created transports and producers in the socket session state map (`socket.data.transportsMap`).
2. **Authorization Roles:**
   - `Host / Co-Host`: Can mute participants, kick users, manage waiting room, lock room.
   - `Participant`: Can produce audio/video/screen (if permitted by room settings).
3. **Short-Lived TURN Credentials:** Generated on demand via REST endpoint using HMAC-SHA1 secret with a 24-hour expiration timestamp.

---

## 5. Signaling Protocol & Reconnect State Machine

### Protocol primitives
Socket.IO event requests rely on explicit **ack callbacks**:

```js
// Client request example
socket.emit('ms:create-transport', { direction: 'send' }, (response) => {
  if (response.error) handleTransportError(response.error);
  else initializeLocalTransport(response.data);
});
```

### Disconnect & Reconnect Lifecycle

```
[CONNECTED] ─── (WS Disconnect) ───► [RECONNECTING] (15s Grace Period)
     │                                     │
     ├── ICE Restart Successful ───────────┼──► [CONNECTED]
     │                                     │
     └── (Grace Period Expired) ───────────┴──► [FAILED / DISCONNECTED]
                                                      │
                                                      └── Prompt User rejoin
```

- **Grace Window:** 15 seconds. The participant remains registered in the room while reconnecting.
- **ICE Restart:** Triggered automatically on the WebRTC transport if socket reconnects or media state enters `disconnected`.

---

## 6. Mediasoup SFU & Simulcast Architecture

### Codec & Layer Configuration

```js
// Mediasoup Router Media Codecs
const mediaCodecs = [
  {
    kind: 'audio',
    mimeType: 'audio/opus',
    clockRate: 48000,
    channels: 2
  },
  {
    kind: 'video',
    mimeType: 'video/VP8',
    clockRate: 90000,
    parameters: {
      'x-google-start-bitrate': 1000
    }
  }
];
```

### Video Simulcast Layers

| Layer | Spatial Scale | Target Bitrate | Max FPS | Purpose |
|-------|--------------|----------------|---------|---------|
| `r0` (Low) | 1/4 (320x180) | 150 Kbps | 15 | Gallery view / Mobile / Weak Network |
| `r1` (Medium) | 1/2 (640x360) | 500 Kbps | 24 | Standard Grid View |
| `r2` (High) | Native (1280x720) | 1.5–2.5 Mbps | 30 | Active Speaker / Pinned Video |

### Adaptive Bitrate & Consumer Tuning
- **Audio Priority:** Audio producers are never paused or bandwidth-restricted.
- **Viewport-Based Layer Switching:**
  - Pinned / Active Speaker -> Consumes `r2` (High).
  - Visible Grid Members -> Consume `r1` (Medium) or `r0` (Low).
  - Off-screen / Hidden Grid Members -> Consumer is **paused** (`consumer.pause()`).

---

## 7. Active Speaker Detection & Grid Management

```
┌─────────────────────────────────────────────────────────────┐
│                    Mediasoup Router                         │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                AudioLevelObserver                     │  │
│  │  - interval: 300ms                                    │  │
│  │  - threshold: -60 dB                                  │  │
│  └──────────────────────────┬────────────────────────────┘  │
└─────────────────────────────┼───────────────────────────────┘
                              │ emit dominant-speaker
                              ▼
                   Signaling Handler Broadcast
                              │
                              ▼
               Client Active Speaker View Switch
```

1. Router attaches `AudioLevelObserver` to audio producers.
2. Emits `dominant-speaker` event when voice activity threshold changes.
3. Client ranks active speakers and dynamically updates subscription targets.

---

## 8. Data Model & Partitioning (Redis vs MongoDB)

```
                            DATA STORAGE BOUNDARIES

     EPHEMERAL / REALTIME STATE              PERSISTENT / HISTORICAL DATA
        (Redis Storage)                          (MongoDB Storage)

 ┌───────────────────────────────┐        ┌───────────────────────────────┐
 │ room:{roomId}:router          │        │ User Collection               │
 │ room:{roomId}:participants    │        │ Meeting Collection            │
 │ socket:{socketId}:user        │        │ Call History Collection       │
 │ user:{userId}:presence        │        │ Personal Room Configurations  │
 │ lock:room:{roomId}            │        └───────────────────────────────┘
 └───────────────────────────────┘
```

### Redis Key Schema
- `room:{roomId}:router` -> String (SFU Node ID & Worker PID).
- `room:{roomId}:participants` -> Hash Set (`socketId` -> `participantMetaData`).
- `user:{userId}:socket` -> String (`socketId`).
- `lock:room:{roomId}` -> Redlock key (5s TTL).

---

## 9. Race Condition Matrix & Deterministic Resolutions

| Race Condition Scenario | Underlying Conflict | Resolution Mechanism |
|-------------------------|---------------------|----------------------|
| **1. Rapid Join -> Leave -> Join** | Asynchronous socket events out of order | Server enforces sequence numbers on socket requests per `participantId`. Rejects stale join request if a higher sequence exists. |
| **2. Produce -> Leave -> Produce** | Transport cleanup while producing | Server validates transport existence before invoking `produce()`. If `leave` has initiated, pending `produce()` promise rejects immediately. |
| **3. Consume -> Producer Close** | Subscribing to an evicted producer | Server returns `404 Producer Closed` error in ACK response. Client cleanly removes render element. |
| **4. Socket Disconnect -> Reconnect Collision** | Old socket still active while new socket connects | Redis presence check invalidates old `socketId`; server emits `ms:force-disconnect` to old socket before binding new socket. |
| **5. Host Leaves -> Co-Host Leaves** | Ownership assignment deadlock | Server evaluates candidate list in room metadata: Co-Host -> Oldest Participant -> Any user. If room empty, starts 120s teardown timer. |
| **6. Concurrent `call:end` Requests** | Duplicate state transitions & logs | Handled via atomic Redis `SETNX` lock (`lock:call:end:{callId}`). Second execution is ignored safely. |

---

## 10. Horizontal Scaling & Distributed SFU Topology

```
                              DISTRIBUTED SFU CLUSTER

                        ┌──────────────────────────────┐
                        │   AWS ALB / NGINX Router     │
                        └──────────────┬───────────────┘
                                       │
                ┌──────────────────────┴──────────────────────┐
                ▼                                             ▼
     ┌─────────────────────┐                       ┌─────────────────────┐
     │  Signaling Node 1   │                       │  Signaling Node 2   │
     └──────────┬──────────┘                       └──────────┬──────────┘
                │                                             │
                └──────────────────────┬──────────────────────┘
                                       ▼
                       ┌──────────────────────────────┐
                       │  Redis Cluster (Pub/Sub &    │
                       │   @socket.io/redis-adapter)  │
                       └──────────────┬───────────────┘
                                       │
                ┌──────────────────────┴──────────────────────┐
                ▼                                             ▼
     ┌─────────────────────┐                       ┌─────────────────────┐
     │   SFU Node 1        │◄── Mediasoup Pipe ───►│   SFU Node 2        │
     │  (Workers 1..N-1)   │    Transport         │  (Workers 1..N-1)   │
     └─────────────────────┘                       └─────────────────────┘
```

When a single room expands beyond one SFU node capacity (>500 active participants), Mediasoup **`PipeTransport`** forwards media router-to-router over internal high-speed private networking (10 Gbps VPC).

---

## 11. AI Audio Egress Architecture

```
                                  AI MEDIA EGRESS

  Mediasoup Router ───► PlainTransport ───► Egress Worker ───► Audio Stream (PCM/Opus)
                                                                       │
                                                                       ▼
                                                             Async Whisper / Gemini API
                                                                       │
                                                                       ▼
                                                             Live Transcript & Summary
```

- **Non-Blocking Egress:** The live WebRTC media path operates independently of AI transcription.
- Mediasoup exposes `PlainTransport` (RTP audio stream), which streams audio directly to an egress worker service without incurring client overhead.

---

## 12. Quantitative Capacity & Resource Calculations

### Bitrate & Bandwidth (100 Active Users, 9 Visible Videos Grid)
- **Ingress per User:** 1 Audio (64 Kbps) + 1 VP8 Video (1.5 Mbps) = ~1.56 Mbps.
- **Egress per User:** 1 Audio Mix (64 Kbps) + 9 VP8 Video Streams (Medium @ 500 Kbps) = ~4.56 Mbps.
- **Total Room Egress:** $100 \times 4.56 \text{ Mbps} = \mathbf{456 \text{ Mbps}}$.

### Node Hardware Requirements
- **1 Server Node (16 vCPU, 32GB RAM, 10Gbps NIC):**
  - **Max Mediasoup Workers:** 15 workers.
  - **Max Media Transports:** ~1,500 active transports.
  - **Max Concurrent Users:** ~300-500 active participants per node.

---

## 13. File & Source Code Map

Key codebase references for the WebRTC subsystem:

- [`server/src/mediasoup/config.js`](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/server/src/mediasoup/config.js): Mediasoup worker and codec parameters.
- [`server/src/mediasoup/manager.js`](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/server/src/mediasoup/manager.js): Worker pool lifecycle and router allocation.
- [`server/src/socket/mediasoup.handlers.js`](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/server/src/socket/mediasoup.handlers.js): Socket signaling event handlers (`ms:join-room`, `ms:produce`, `ms:consume`).
- [`server/src/socket/call.socket.js`](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/server/src/socket/call.socket.js): Call initiation, accept, reject, and history tracking.
- [`docs/architecture/call-architecture.md`](file:///d:/Mini_Full_stack_App/CodeAlpha-fullstack-assesment/Pulse-chat-app/docs/architecture/call-architecture.md): Scalability and single-worker bottleneck analysis.
