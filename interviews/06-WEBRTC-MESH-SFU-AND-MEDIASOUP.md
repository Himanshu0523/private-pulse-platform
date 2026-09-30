# Module 06 — WebRTC Infrastructure: Mesh vs Mediasoup SFU Architecture

> **Covered Question Sections**: 14 (WebRTC Fundamentals), 15 (Mesh vs SFU vs MCU Topologies), 16 (Mediasoup C++ Workers & Simulcast) & 17 (WebRTC Failure Scenarios & Self-Healing)

---

## 🎥 Section 14 & 15: WebRTC Fundamentals & Topology Selection

### Q14.1: Explain WebRTC Protocols: SDP, ICE, STUN, TURN, DTLS, and SRTP.
WebRTC enables peer-to-peer browser media streaming, but requires signaling infrastructure to establish connectivity.

```
Client A (Browser)                  Signaling Server (Socket.IO)                  Client B (Browser)
   │                                             │                                            │
   │─── 1. SDP Offer (Codecs, Media Types) ─────►│                                            │
   │                                             │─── 2. SDP Offer ──────────────────────────►│
   │                                             │                                            │
   │                                             │◄── 3. SDP Answer ──────────────────────────│
   │◄── 4. SDP Answer ───────────────────────────│                                            │
   │                                             │                                            │
   │─── 5. ICE Candidates (IP/Ports) ───────────►│─── 6. ICE Candidates ─────────────────────►│
   │                                             │                                            │
   ▼                                                                                          ▼
 ══════════════ Direct SRTP / UDP Media Stream (Encrypted via DTLS Handshake) ══════════════════
```

#### Protocol Definitions:
- **SDP (Session Description Protocol)**: Text format specifying media capabilities (Video codecs: VP8/H264/AV1, Audio: Opus, resolution, bitrate).
- **ICE (Interactive Connectivity Establishment)**: Framework for discovering network pathways between peers.
- **STUN (Session Traversal Utilities for NAT)**: Server used by browser to discover its public IP and UDP port behind NAT routers.
- **TURN (Traversal Using Relays around NAT)**: Relay server used when symmetric NAT/firewalls block direct P2P connections (~15-20% of calls). Media streams through TURN relay server over encrypted UDP/TCP.
- **DTLS (Datagram Transport Layer Security)**: Performs secure key exchange over UDP before media flow.
- **SRTP (Secure Real-time Transport Protocol)**: Encrypts actual audio/video RTP packets using keys derived during DTLS handshake.

---

### Q15.1: Mesh vs SFU vs MCU Topology Trade-off Matrix.

```
      MESH TOPOLOGY                   SFU TOPOLOGY (Mediasoup)               MCU TOPOLOGY
 (Peer-to-Peer 1:1 Calls)               (Pulse Group Calls)              (Legacy Telephony)

    [A] ◄──────► [B]                        [A]                              [A]
     ▲  \      /  ▲                          │                                │ (1 Upload)
     │   \    /   │                          ▼                                ▼
     │    \  /    │                     ┌──────────┐                     ┌──────────┐
     │     \/     │                     │Mediasoup │                     │ MCU      │
     │     /\     │                     │  SFU     │                     │ Decodes &│
     ▼    /  \    ▼                     └┬────────┬┘                     │ Mixes Video
    [C] ◄──────► [D]                     │        │                      └────┬─────┘
                                         ▼        ▼                           ▼
  N*(N-1) Connections                  [B]       [C]                        [B],[C],[D]
 (Collapses at >4 users)          1 Upload, N-1 Downloads               1 Mixed Stream
                                                                        (Extreme Server CPU)
```

#### Detailed Comparison

| Metric | Mesh (P2P) | SFU (Selective Forwarding Unit) | MCU (Multipoint Control Unit) |
| :--- | :--- | :--- | :--- |
| **Topology** | Direct peer-to-peer mesh | Centralized server media router | Centralized server media mixer |
| **Client Upload** | $N - 1$ streams (Extreme) | **1 stream** (Constrained & Constant) | **1 stream** |
| **Client Download** | $N - 1$ streams | $N - 1$ streams | **1 stream** (Pre-mixed single video) |
| **Server CPU Usage** | Zero (No server media processing) | **Low** (Passes raw RTP packets without decoding) | **Extreme** (Decodes, resizes, & re-encodes video) |
| **Server Bandwidth** | Zero | High (Forwards incoming streams to receivers) | High |
| **Max Call Size** | 3–4 participants max | **50–100+ participants** | 100+ participants |
| **Pulse Usage** | Small 1:1 or 3-user calls | **Default for all group meetings** | N/A |

---

## ⚙️ Section 16: Mediasoup C++ Workers & Multi-Process Architecture

### Q16.1: Why does Mediasoup use C++ Workers and how do Routers, Transports, Producers, and Consumers interact?

#### Why C++ Sub-Processes?
Node.js is single-threaded and executes inside V8. Parsing 60 frames per second of raw encrypted binary RTP network packets for 50 video streams in V8 JS would introduce garbage collection pauses, dropped video frames, and severe event-loop lag. Mediasoup spawns dedicated **C++ worker binaries** outside V8. Communication between Node.js and C++ workers occurs over high-speed IPC Unix Domain Sockets / Pipe IPC.

```
┌────────────────────────────────────────────────────────┐
│ Node.js Application Layer (server/src/mediasoup)       │
│ - Orchestrates signaling, rooms, ACL permissions       │
└───────────────────────────┬────────────────────────────┘
                            │ (Node IPC Sockets)
                            ▼
┌────────────────────────────────────────────────────────┐
│ Mediasoup C++ Worker Sub-Process                       │
│ ┌────────────────────────────────────────────────────┐ │
│ │ Router (Virtual Media Switch per Call Room)        │ │
│ │  ├── WebRtcTransport (Producer - User A Video)    │ │
│ │  ├── WebRtcTransport (Consumer - User B Receiver) │ │
│ │  └── Direct RTP Pipeline Engine                    │ │
│ └────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────┘
```

#### Core Mediasoup Abstractions:
1. **Worker**: OS process running C++ engine (1 worker per CPU core).
2. **Router**: Virtual media router instance handling room signaling and codec negotiation.
3. **Transport**: Network pipeline representing ICE/DTLS connection between client and SFU.
4. **Producer**: Incoming audio/video track sent by client to Mediasoup.
5. **Consumer**: Outgoing audio/video track forwarded from Mediasoup to client.

---

### Q16.2: Explain Mediasoup Connection Handshake Flow in Pulse.

```
Client                               Express Socket Server                      Mediasoup C++ Worker
  │                                            │                                          │
  │─── 1. ms:get-router-rtp-capabilities ─────►│                                          │
  │◄── 2. Router RTP Capabilities ─────────────│                                          │
  │                                            │                                          │
  │─── 3. ms:create-web-rtc-transport ────────►│─── 4. router.createWebRtcTransport() ────►│
  │◄── 5. Transport Parameters (IP, Port, ICE)─│◄── 6. Created Transport ──────────────────│
  │                                            │                                          │
  │─── 7. ms:connect-transport (DTLS Params) ─►│─── 8. transport.connect() ───────────────►│
  │                                            │                                          │
  │─── 9. ms:produce (Kind, RTP Parameters) ──►│─── 10. transport.produce() ─────────────►│
  │◄── 11. Producer ID assigned ───────────────│◄── 12. Returns Producer ─────────────────│
```

---

### Q16.3: What is Simulcast and how does Adaptive Bitrate routing work?
**Answer**:
Simulcast solves the **"Weakest Link Problem"** in multi-party calls. In standard WebRTC, if one participant has poor 3G connection, the publisher is forced to reduce video quality for everyone.

#### Pulse Simulcast Architecture:
Publisher sends **3 spatial resolution layers** simultaneously over a single WebRTC transport:

```
                          ┌── High Layer (720p @ 1.5 Mbps) ──────► Sent to Desktop / Fiber Users
Publisher Client ─────────┼── Medium Layer (360p @ 500 Kbps) ────► Sent to Tablet Users
(3 Simulcast Streams)     └── Low Layer (180p @ 150 Kbps) ───────► Sent to 3G / Mobile Users
                                         │
                                         ▼
                                Mediasoup SFU Router
                         (Dynamically selects & forwards layer
                          based on downstream RTCP Receiver Reports)
```

1. Mediasoup monitors incoming RTCP Receiver Reports (packet loss, RTT, jitter).
2. If Receiver B experiences bandwidth drops, Mediasoup SFU dynamically switches Consumer B to the **Low Layer** without interrupting other participants receiving High Layer!

---

### Q16.4: How do you select least-loaded Mediasoup workers and handle worker crashes?

#### 1. Least-Loaded Worker Selection Algorithm
```javascript
// server/src/mediasoup/manager.js
class MediasoupManager {
  getLeastLoadedWorker() {
    let selectedWorker = null;
    let minLoad = Infinity;

    for (const worker of this.workers) {
      // Calculate load metric: Active Routers + Resource Weight
      const load = worker.appData.routers.size;
      if (load < minLoad) {
        minLoad = load;
        selectedWorker = worker;
      }
    }
    return selectedWorker;
  }
}
```

#### 2. Self-Healing Worker Crash Recovery:
```javascript
worker.on('died', (error) => {
  logger.error(`Mediasoup C++ worker died [pid: ${worker.pid}]`, error);
  // 1. Remove dead worker from active pool
  this.workers.delete(worker);
  
  // 2. Immediately spawn replacement worker
  this.createWorker();

  // 3. Emit room notification to clients to re-trigger media renegotiation
  io.to(roomId).emit('call:media-reconnect-required');
});
```

---

## 🛠️ Section 17: WebRTC Failure Scenarios & Leak Prevention

### Q17.1: How do you clean up Mediasoup Transports/Producers when users disconnect?
**Answer**:
Orphaned WebRTC media transports drain system sockets and UDP ports.
- **Pulse Clean-up Strategy**:
  When socket disconnects or user leaves call:
  1. `consumer.close()` and `producer.close()` are called on Mediasoup objects.
  2. `transport.close()` frees UDP port range allocations.
  3. Clear references from internal `Map<roomId, CallState>` to allow V8 Garbage Collector to reclaim Node memory.
  4. If user refreshes browser, new transport is created while old transport expires automatically via Mediasoup's ICE timeout (`iceTimeout: 10000ms`).
