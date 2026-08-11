# Private Pulse Platform ⚡

[![Vercel Deployment](https://img.shields.io/badge/Vercel-Frontend-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://private-pulse-platform.vercel.app)
[![Render Deployment](https://img.shields.io/badge/Render-Backend_API-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://private-pulse-platform-backend.onrender.com)
[![WebRTC MediaSoup](https://img.shields.io/badge/WebRTC-MediaSoup_SFU-FF6B6B?style=for-the-badge&logo=webrtc&logoColor=white)](https://mediasoup.org)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-Realtime-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)

**Private Pulse Platform** is a high-performance, real-time collaboration ecosystem featuring E2EE messaging, WebRTC Selective Forwarding Unit (SFU) audio/video conferencing, real-time whiteboarding, and horizontal micro-scaling capabilities.

> 🔗 **Live Web Demo:** [https://private-pulse-platform.vercel.app](https://private-pulse-platform.vercel.app)  
> 📡 **API Service Base:** `https://private-pulse-platform-backend.onrender.com`

---

## 🏛️ Executive Architecture Summary

Private Pulse Platform is architected for **sub-100ms real-time communications** and seamless cross-node horizontal scaling:

```mermaid
flowchart TD
    subgraph Client ["Client Tier (Vercel Edge)"]
        UI["React 18 + Vite SPA"]
        SocketEngine["Socket.IO Client"]
        MediaDevice["MediaSoup RTP Device"]
    end

    subgraph Gateway ["Gateway & API Tier (Render)"]
        ExpressApp["Express.js REST Engine"]
        SocketGateway["Socket.IO Server Gateway"]
        MediaSoupSFU["MediaSoup Worker (C++ Native SFU)"]
    end

    subgraph Data ["Data & Memory Tier"]
        MongoDB[("MongoDB Atlas Primary Store")]
        Redis[("Redis Cluster (Pub/Sub & Caching)")]
    end

    UI -->|"HTTPS REST"| ExpressApp
    SocketEngine <==>"WSS Real-time Events"<==> SocketGateway
    MediaDevice <==>"WebRTC Media Streams (RTP)"<==> MediaSoupSFU

    ExpressApp --> MongoDB
    ExpressApp --> Redis
    SocketGateway <==>"@socket.io/redis-adapter"<==> Redis
```

---

## 🚀 Key Technical Highlights & Engineering Decisions

### 1. WebRTC SFU vs. Peer-to-Peer Mesh (MediaSoup Engine)
- **Problem:** Mesh WebRTC requires $N \times (N-1)$ streams, causing CPU and uplink bandwidth saturation in group calls with 4+ participants.
- **Solution:** Integrated a native C++ **MediaSoup SFU worker**. Each client transmits exactly 1 audio and 1 video stream; the SFU selectively routes streams to peers without re-encoding, preserving sub-100ms latency.

### 2. Multi-Node Socket.IO Horizontal Scaling
- Decoupled Socket.IO gateway memory states using `@socket.io/redis-adapter`.
- Real-time broadcasts (`user:{id}`, `room:{id}`) propagate globally across Redis Pub/Sub channels to ensure zero message loss across distributed backend instances.

### 3. Production UX & Anti-Flicker Design Tokens
- Built custom visual loading design systems featuring **conic gradient rings**, **200ms anti-flicker delay timers** (preventing brief layout flashes for fast API calls), and full **ARIA screen reader compliance**.

---

## 🧰 Technology Stack Matrix

| Layer | Technologies & Tools |
|---|---|
| **Client Frontend** | React 18, Vite, Tailwind CSS v4, Custom Theme Tokens, Lucide Icons |
| **Real-Time Communication** | Socket.IO Client/Server, MediaSoup WebRTC SFU, WebRtcTransport |
| **API & Gateway** | Node.js, Express.js, AsyncLocalStorage, CORS Isolation, Helmet |
| **Database & Caching** | MongoDB Atlas (Mongoose ORM), Upstash Redis (Pub/Sub & Presence Cache) |
| **Hosting & CI/CD** | Vercel Global Edge (Client), Render Cloud (Backend Engine) |

---

## 📚 Technical Documentation Suite

Deep-dive architecture specifications and engineering models are available in the [`docs/`](./docs) folder:

- 📐 [**`docs/ARCHITECTURE.md`**](./docs/ARCHITECTURE.md) — Comprehensive technical blueprint, layer breakdowns, and WebRTC topology sequence diagrams.
- 📡 [**`docs/API_SPECIFICATION.md`**](./docs/API_SPECIFICATION.md) — REST API endpoint matrices, envelope formats, and Socket.IO real-time event specifications.
- 🗄️ [**`docs/DATABASE_DESIGN.md`**](./docs/DATABASE_DESIGN.md) — Entity-Relationship Diagrams (ERD), MongoDB indexing strategies, and Redis caching topologies.

---

## 🛡️ Security & CORS Standards

- **Cross-Origin Resource Sharing (CORS)**: Strict origin matching (`https://private-pulse-platform.vercel.app` & Vercel preview environments) positioned at the top of the Express middleware stack for preflight isolation.
- **Token Security**: JWT Access & Refresh Token rotation model paired with encrypted payload transmission over TLS.

---

*Engineered with precision for high-concurrency real-time communications.*