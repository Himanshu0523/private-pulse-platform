# Pulse — Real-Time Communication & Collaboration Platform

A production-grade, full-stack real-time communication platform featuring **End-to-End Encryption (E2EE)**, **AI Conversation & Thread Summarization**, **Mediasoup WebRTC multi-party video/audio calls**, **group & direct messaging**, **threaded discussions**, **interactive collaborative whiteboard**, **team workspace multi-tenancy**, **knowledge base hub**, and **scheduled messaging** — built with a scalable MVC architecture.

---

## 📌 Tech Stack

| Layer              | Technology                                                            |
| ------------------ | --------------------------------------------------------------------- |
| **Frontend** | React 19, Vite 8, TailwindCSS 4, Zustand, React Query, React Router 7 |
| **Backend**  | Node.js, Express 5, Socket.IO 4, Mediasoup (SFU Worker Pool)          |
| **Security & E2EE** | Web Crypto API (AES-256-GCM / ECDH) client-side payload encryption |
| **AI Intelligence** | AI Conversation Summarization Engine & AI Natural Language Search    |
| **Database** | MongoDB (Mongoose 9) + GridFS (file attachments storage)              |
| **Cache**    | Redis (ioredis) — Socket pub/sub & session caching                   |
| **Auth**     | JWT (Access + Refresh tokens), bcryptjs                               |
| **Realtime** | Socket.IO (chat, presence, signaling, whiteboard), Mediasoup (WebRTC SFU) |
| **Logging**  | Winston + Morgan                                                      |
| **Metrics**  | prom-client (Prometheus compatible)                                   |

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT (React)                          │
│  Vite Dev Server (:5173)                                        │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │  Zustand  │ │  React   │ │  Axios   │ │  Socket.IO       │   │
│  │  Stores   │ │  Query   │ │  HTTP    │ │  Client          │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
└──────────────────────────┬──────────────────────────────────────┘
                           │ HTTP REST + WebSocket
┌──────────────────────────▼──────────────────────────────────────┐
│                        SERVER (Express)                          │
│  Port :5000                                                      │
│  ┌────────────┐ ┌────────────┐ ┌──────────┐ ┌──────────────┐   │
│  │  REST API   │ │ Socket.IO  │ │Mediasoup │ │  Middleware   │   │
│  │  Routes     │ │ Handlers   │ │  SFU     │ │  Pipeline     │   │
│  └──────┬─────┘ └──────┬─────┘ └────┬─────┘ └──────────────┘   │
│         │              │            │                            │
│  ┌──────▼──────────────▼────────────▼───────────────────────┐   │
│  │              Controllers → Services → Models              │   │
│  └───────────────────────┬──────────────────────────────────┘   │
└──────────────────────────┬──────────────────────────────────────┘
                           │
          ┌────────────────┼────────────────┐
          ▼                ▼                ▼
   ┌────────────┐  ┌────────────┐   ┌────────────┐
   │  MongoDB   │  │   Redis    │   │   GridFS    │
   │  (Atlas)   │  │  (Cache/   │   │   (Files)   │
   │            │  │   Pub/Sub) │   │             │
   └────────────┘  └────────────┘   └─────────────┘
```

---

## 🧠 System Design — High Level Architecture

```mermaid
graph TB
    subgraph Client["🖥️ Client Layer"]
        Browser["React SPA<br/>Vite :5173"]
        SW["Socket.IO Client"]
        MSC["mediasoup-client<br/>WebRTC"]
    end

    subgraph Server["⚙️ Server Layer :5000"]
        Express["Express 5<br/>REST API"]
        SIO["Socket.IO Server"]
        SFU["Mediasoup SFU<br/>Worker Pool"]
        MW["Middleware Pipeline<br/>Auth, CORS, Helmet,<br/>Rate Limit, Audit"]
    end

    subgraph Data["💾 Data Layer"]
        Mongo["MongoDB Atlas<br/>Primary DB"]
        GridFS["GridFS<br/>File Storage"]
        Redis["Redis<br/>Pub/Sub + Cache"]
    end

    subgraph External["🌐 External"]
        STUN["STUN/TURN<br/>ICE Servers"]
    end

    Browser -->|"HTTP REST"| Express
    Browser -->|"WebSocket"| SIO
    MSC -->|"WebRTC Media"| SFU
    MSC -->|"ICE Candidates"| STUN

    Express --> MW --> Mongo
    Express --> GridFS
    SIO --> Redis
    SFU -->|"RTP Forwarding"| MSC
```

---

## ⚡ Current Status & System Health

| Component | Status | Tech / Details |
| :--- | :---: | :--- |
| **Backend REST API** | 🟢 Operational | Node.js (v18+) + Express 5 (`:5000`) |
| **Frontend SPA** | 🟢 Operational | React 19 + Vite 8 (`:5173`) |
| **WebRTC SFU** | 🟢 Operational | Mediasoup SFU Worker Pool + Idempotent Transports |
| **Realtime Engine** | 🟢 Operational | Socket.IO 4 (Chat, Presence, Signaling, Whiteboard) |
| **Database** | 🟢 Operational | MongoDB Atlas + Mongoose 9 + GridFS Bucket |
| **Cache & State** | 🟢 Operational | Redis (ioredis) Pub/Sub & Session Cache |
| **Authentication** | 🟢 Operational | JWT Access Tokens + HTTP-Only Refresh Token Cookies |
| **End-to-End Encryption** | 🟢 Operational | Web Crypto API (AES-256-GCM / ECDH) Client-side Payload Encryption |
| **AI Intelligence** | 🟢 Operational | AI Conversation Summarization & Smart Search Engine |
| **Accessibility & UI** | 🟢 Operational | TailwindCSS 4 + WCAG 2.1 Compliant High-Contrast Themes |

---

## 🚀 Current Features

### 🎙️ 1. Real-Time Mediasoup WebRTC Video & Audio Calls
- **Selective Forwarding Unit (SFU)**: Powered by Mediasoup for high-scale, low-latency multi-party video conferencing.
- **Idempotent Connection Handling**: Prevents `MS_CONNECT_TRANSPORT` duplicate transport errors.
- **In-Call Controls**: Toggle mic/video, screen sharing, grid/gallery view, and active speaker focus.
- **Meeting Creation Wizard**: Setup custom room names, security lock options, max participant limits, and 8-character unique room codes.
- **1-Click Shareable Invites**: Instantly generate and copy `/room/<roomCode>` share links with visual feedback toasts.
- **Host Role Privileges**: Host controls (`isHost`) to lock room, mute participants, or end call for everyone.

### 💬 2. Real-Time Messaging & Threaded Conversations
- **Direct & Group Chats**: Instant messaging powered by Socket.IO with typing indicators and read receipts.
- **Threaded Replies**: Reply directly to specific messages in nested conversation threads.
- **Scheduled Messages**: Schedule messages for automated delivery at future timestamps.
- **Rich Media & File Attachments**: Send inline images, audio clips, and files stored safely in MongoDB GridFS.

### 🔒 3. End-to-End Encryption (E2EE) Infrastructure
- **Zero-Knowledge Payload Security**: Messages encrypted client-side using AES-256-GCM before sending; server only stores encrypted ciphertexts.
- **ECDH Key Exchange**: Secure public-key cryptography for 1:1 and private conversation key derivation.
- **Encryption Context & Key Management**: Managed via `EncryptionProvider` React context with session-persistent cryptographic credentials.

### 🤖 4. AI Assistant & Conversation Summarization
- **Thread & Chat Summarization**: Instant AI summarization of unread chat streams, long conversation threads, and meeting notes.
- **Smart AI Context Search**: Natural language querying and context synthesis across knowledge articles, rooms, and chat archives.

### 🏢 5. Workspaces & Team Multi-Tenancy
- **Workspace Isolation**: Segment communication channels, rooms, and files by team or project workspace.
- **Role-Based Access Control (RBAC)**: Role permissions (Admin, Moderator, Member) governing workspace settings and channel administration.

### 🎨 6. Collaborative Interactive Whiteboard
- **Synchronized Drawing Canvas**: Real-time multi-user drawing synchronized via Socket.IO events.
- **Canvas Tools**: Color picker, stroke width adjustment, undo history, and clear canvas actions.

### 📚 7. Knowledge Base Hub
- **Team Documentation**: Knowledge base article creation, editing, and organization.
- **Tagging & Search**: Categorize articles with tags and instant text-based search.

### 🔍 8. AI Smart Search & Backdrop Command Palette
- **Global Search Modal**: Search across users, meeting rooms, files, messages, and knowledge base articles.
- **Backdrop Scrim Overlay**: High-contrast dark backdrop scrim with `backdrop-blur` and z-index isolation preventing header bleed.

### 🔔 9. Notifications Hub & Do Not Disturb (DND)
- **Granular Preferences**: Per-channel notification muting and preference toggles.
- **Do Not Disturb Scheduler**: Configure DND hours and quiet periods.
- **Smart Digests & Badges**: Real-time notification updates with unread counts and delivery confirmation.

### 👥 10. Presence & Friend Management
- **Live Presence Engine**: Online, offline, away, and busy status with periodic heartbeat checks.
- **Friend Operations**: Send, accept, reject, or block users with instant dual-sided Socket.IO UI updates.

---

## 📊 Database Schema (Entity Relationship)

```mermaid
erDiagram
    USER {
        ObjectId _id PK
        String email UK "unique, indexed"
        String password "hashed, select:false"
        String displayName "max 50 chars"
        String avatar "nullable"
        String bio "max 200 chars"
        String status "online|offline|away|busy"
        Date lastSeen
        Array refreshTokens "token, expiresAt"
        Object settings "notifications, privacy, theme"
        Date createdAt
        Date updatedAt
    }

    ROOM {
        ObjectId _id PK
        String roomCode UK "8 chars, uppercase"
        String type "instant|personal|scheduled"
        ObjectId host FK "ref: User"
        Array participants "user, joinedAt, isMuted, isVideoOff"
        Boolean isActive "indexed"
        Number maxParticipants "1-200, default 50"
        Object settings "screenShare, whiteboard, chat, locked"
        ObjectId owner FK "ref: User"
        Date expiresAt "nullable"
    }

    CONVERSATION {
        ObjectId _id PK
        Array participants FK "ref: User[]"
        ObjectId lastMessage FK "ref: Message"
        String groupName "max 100, groups only"
        String groupAvatar "groups only"
        ObjectId createdBy FK "ref: User"
        Array admins FK "ref: User[]"
        Date lastMessageAt "indexed"
        Boolean isGroup "default false"
    }

    MESSAGE {
        ObjectId _id PK
        ObjectId Conversation FK "ref: Conversation"
        ObjectId sender FK "ref: User"
        String content "max 5000 chars"
        String type "text|emoji|image|file|system"
        String status "sent|delivered|read"
        Date deliveredAt
        Date readAt
        Array reactions "emoji, user"
        Boolean isDeleted
        Array editHistory "content, editedAt"
        ObjectId replyTo FK "ref: Message"
    }

    FRIEND {
        ObjectId _id PK
        ObjectId requester FK "ref: User"
        ObjectId recipient FK "ref: User"
        String status "pending|accepted|rejected|blocked"
    }

    CALL {
        ObjectId _id PK
        Array participants FK "ref: User[]"
        String type "audio|video"
        String status "pending|accepted|rejected|missed|ended"
        Date startedAt
        Date endedAt
        Number duration "seconds"
        ObjectId initiator FK "ref: User"
        ObjectId conversation FK "ref: Conversation"
    }

    FILE {
        ObjectId _id PK
        String filename
        String originalName
        String mimetype
        Number size "bytes"
        ObjectId gridFsId "ref: GridFS bucket"
        ObjectId uploader FK "ref: User"
        ObjectId conversation FK "ref: Conversation"
        String description
    }

    NOTIFICATION {
        ObjectId _id PK
        ObjectId recipient FK "ref: User, indexed"
        String type "friend_request|friend_accepted|new_message|incoming_call|missed_call|mention|group_invite"
        ObjectId referenceId "polymorphic ref"
        ObjectId from FK "ref: User"
        ObjectId conversation FK "ref: Conversation"
        Mixed payload "flexible data"
        Boolean read
        Date readAt
        Boolean delivered
        Date deliveredAt
    }

    AUDITLOG {
        ObjectId _id PK
        ObjectId user FK "ref: User"
        String action "LOGIN|LOGOUT|PASSWORD_CHANGE|PROFILE_UPDATE|DELETE_ACCOUNT"
        String ip
        String userAgent
        Mixed details
        Boolean success
    }

    USER ||--o{ ROOM : "hosts"
    USER ||--o{ ROOM : "participates"
    USER ||--o{ MESSAGE : "sends"
    USER ||--o{ FRIEND : "requester"
    USER ||--o{ FRIEND : "recipient"
    USER ||--o{ CALL : "initiates"
    USER ||--o{ FILE : "uploads"
    USER ||--o{ NOTIFICATION : "receives"
    USER ||--o{ AUDITLOG : "generates"
    USER ||--o{ CONVERSATION : "participates"
    CONVERSATION ||--o{ MESSAGE : "contains"
    CONVERSATION ||--o{ CALL : "has"
    CONVERSATION ||--o{ FILE : "attachments"
    CONVERSATION ||--o{ NOTIFICATION : "triggers"
    MESSAGE ||--o| MESSAGE : "replyTo"
```

---

## 🔐 Authentication Flow (JWT Dual Token)

```mermaid
sequenceDiagram
    participant C as Client
    participant S as Server
    participant DB as MongoDB
    participant R as Redis

    Note over C,DB: Registration
    C->>S: POST /api/auth/register (email, password, displayName)
    S->>S: Validate input (Joi)
    S->>DB: Check email uniqueness
    S->>S: Hash password (bcrypt, 12 rounds)
    S->>DB: Save User document
    S->>S: Generate Access Token (JWT, 15min)
    S->>S: Generate Refresh Token (JWT, 7d)
    S->>DB: Store hashed refresh token in User.refreshTokens[]
    S-->>C: 200 OK + accessToken + Set-Cookie(refreshToken, httpOnly)

    Note over C,DB: Login
    C->>S: POST /api/auth/login (email, password)
    S->>DB: Find user by email (include password)
    S->>S: bcrypt.compare(password, hash)
    S->>S: Generate new token pair
    S->>DB: Store refresh token
    S-->>C: 200 OK + tokens

    Note over C,S: Authenticated Request
    C->>S: GET /api/users/me (Authorization: Bearer <accessToken>)
    S->>S: auth.middleware.js → verifyAccessToken(JWT)
    S->>S: Attach req.user
    S->>DB: Query data
    S-->>C: 200 OK + user data

    Note over C,S: Token Refresh
    C->>S: POST /api/auth/refresh (cookie: refreshToken)
    S->>S: Verify refresh token JWT
    S->>DB: Validate token exists in User.refreshTokens[]
    S->>S: Generate new access token
    S-->>C: 200 OK + new accessToken

    Note over C,S: Logout
    C->>S: POST /api/auth/logout
    S->>DB: Remove refresh token from User.refreshTokens[]
    S-->>C: 200 OK + Clear cookie
```

---

## 📡 Real-Time Communication Architecture

```mermaid
graph TB
    subgraph ClientA["Client A"]
        UA["User A Browser"]
        SCA["Socket.IO Client A"]
        MSCA["mediasoup-client A"]
    end

    subgraph ClientB["Client B"]
        UB["User B Browser"]
        SCB["Socket.IO Client B"]
        MSCB["mediasoup-client B"]
    end

    subgraph SocketLayer["Socket.IO Server"]
        AUTH["Socket Auth Middleware<br/>JWT Verification"]
        CHAT["chat.socket.js<br/>Messages, Typing, Read Receipts"]
        CALL["call.socket.js<br/>Initiate, Accept, Reject, End"]
        SIG["signaling.socket.js<br/>Offer, Answer, ICE"]
        PRES["presence.socket.js<br/>Online/Offline, Heartbeat"]
        WB["whiteboard.handlers.js<br/>Draw, Clear, Undo"]
        MSH["mediasoup.handlers.js<br/>Transport, Produce, Consume"]
    end

    subgraph MediaLayer["Mediasoup SFU"]
        W["Worker Pool"]
        R["Router<br/>RTP Capabilities"]
        PT["Producer Transports"]
        CT["Consumer Transports"]
    end

    subgraph PubSub["Redis Pub/Sub"]
        CH["Channel: socket.io"]
    end

    SCA --> AUTH --> CHAT & CALL & SIG & PRES & WB & MSH
    SCB --> AUTH

    CHAT --> CH
    PRES --> CH
    CH --> SCB

    MSH --> W --> R
    R --> PT & CT
    MSCA -->|"Produce Audio/Video"| PT
    CT -->|"Consume Audio/Video"| MSCB
```

---

## 🔄 Request Lifecycle

```mermaid
flowchart LR
    A["Client Request"] --> B["requestId.js<br/>Assign UUID"]
    B --> C["requestContext.js<br/>AsyncLocalStorage"]
    C --> D["logging.js<br/>Winston Logger"]
    D --> E["metrics.js<br/>Prometheus Counter"]
    E --> F["CORS<br/>Origin Whitelist"]
    F --> G["Helmet<br/>Security Headers"]
    G --> H["compression<br/>gzip Response"]
    H --> I["express.json<br/>Body Parser 50MB"]
    I --> J["cookieParser<br/>Parse Cookies"]
    J --> K["Morgan<br/>HTTP Logger"]

    K --> L{"Route Type?"}

    L -->|"Public"| M["/api/auth/*<br/>/health"]
    L -->|"Protected"| N["auth.middleware.js<br/>JWT Verify"]

    N --> O["audit.middleware.js<br/>Log Action"]
    O --> P["Controller<br/>Business Logic"]
    P --> Q["Service Layer"]
    Q --> R["Model Layer<br/>Mongoose"]
    R --> S["MongoDB"]

    P --> T["Response"]
    T --> U["errorHandler.js<br/>Catch Errors"]
```

---

---

## 🔄 Socket Connection Lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant SIO as Socket.IO Server
    participant Redis as Redis
    participant DB as MongoDB

    C->>SIO: connect(token)
    SIO->>SIO: io.use() → JWT verify
    SIO->>DB: Find user by decoded.id
    SIO->>SIO: Attach socket.user, socket.userId

    Note over SIO: Connection established
    SIO->>SIO: socket.join("user:{userId}")
    SIO->>Redis: Publish user:online event
    SIO-->>C: Connected

    Note over C,SIO: Active Session
    C->>SIO: send-message (conversationId, content)
    SIO->>DB: Save Message
    SIO->>SIO: io.to("user:{recipientId}").emit("message-received")

    C->>SIO: typing (conversationId)
    SIO->>SIO: Broadcast to conversation participants

    C->>SIO: join-room (roomCode)
    SIO->>SIO: socket.join("room:{roomCode}")
    SIO->>SIO: Broadcast "user-joined" to room

    Note over C,SIO: Disconnection
    C->>SIO: disconnect
    SIO->>Redis: Publish user:offline event
    SIO->>DB: Update user.lastSeen
```

---

## 📈 Scaling Strategy

```mermaid
graph TB
    subgraph LB["Load Balancer (Nginx/ALB)"]
        STICKY["Sticky Sessions<br/>for WebSocket"]
    end

    subgraph Instances["Node.js Instances"]
        N1["Instance 1<br/>Express + Socket.IO + Mediasoup"]
        N2["Instance 2<br/>Express + Socket.IO + Mediasoup"]
        N3["Instance N<br/>Express + Socket.IO + Mediasoup"]
    end

    subgraph SharedState["Shared State"]
        RedisAdapter["Redis<br/>Socket.IO Adapter<br/>Pub/Sub across instances"]
        MongoDB["MongoDB Atlas<br/>Replica Set"]
        S3["GridFS / S3<br/>Shared File Storage"]
    end

    STICKY --> N1 & N2 & N3
    N1 & N2 & N3 --> RedisAdapter
    N1 & N2 & N3 --> MongoDB
    N1 & N2 & N3 --> S3
```

### Horizontal Scaling Approach

| Concern                      | Strategy                                                       |
| ---------------------------- | -------------------------------------------------------------- |
| **Socket.IO scaling**  | Redis adapter (`socket.io-redis`) for cross-instance pub/sub |
| **Session stickiness** | Load balancer sticky sessions (WebSocket requires it)          |
| **Mediasoup workers**  | One worker per CPU core, router-per-room pattern               |
| **Database**           | MongoDB Atlas replica set, read replicas for queries           |
| **File storage**       | GridFS for dev, swap to S3 for production                      |
| **Caching**            | Redis for presence, room state, and frequently accessed data   |
| **Rate limiting**      | `express-rate-limit` per IP, configurable per endpoint       |

---

---

## ⚙️ Environment Variables

### Server (`server/.env`)

| Variable               | Description               | Example                       |
| ---------------------- | ------------------------- | ----------------------------- |
| `PORT`               | Server port               | `5000`                      |
| `NODE_ENV`           | Environment               | `development`               |
| `MONGO_URI`          | MongoDB connection string | `mongodb+srv://...`         |
| `JWT_ACCESS_SECRET`  | JWT access token secret   | (random base64 string)        |
| `JWT_REFRESH_SECRET` | JWT refresh token secret  | (random base64 string)        |
| `CLIENT_URL`         | Frontend URL (CORS)       | `http://localhost:5173`     |
| `REDIS_HOST`         | Redis server host         | `localhost`                 |
| `REDIS_PORT`         | Redis server port         | `6379`                      |
| `REDIS_PASSWORD`     | Redis password (optional) |                               |
| `TURN_URL`           | TURN server URL           | `your-turn-server.com:3478` |
| `UPLOAD_DIR`         | File upload directory     | `uploads`                   |
| `MAX_FILE_SIZE`      | Max upload size (bytes)   | `5242880` (5MB)             |
| `LOG_LEVEL`          | Logging level             | `debug`                     |

### Client (`client/.env`)

| Variable            | Description          | Example                   |
| ------------------- | -------------------- | ------------------------- |
| `VITE_API_URL`    | Backend API base URL | `http://localhost:5000` |
| `VITE_SOCKET_URL` | Socket.IO server URL | `http://localhost:5000` |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **MongoDB** (Atlas or local)
- **Redis** (local or cloud)

### Installation

```bash
# 1. Clone the repo
git clone <repo-url>
cd Project-4

# 2. Install server dependencies
cd server
npm install

# 3. Install client dependencies
cd ../client
npm install
```

### Running in Development

```bash
# Terminal 1 — Start server
cd server
npm run dev          # Nodemon on :5000

# Terminal 2 — Start client
cd client
npm run dev          # Vite on :5173
```

### Database Setup

```bash
# Sync MongoDB indexes (run once)
cd server
npm run sync-indexes
```

---

## 🗂️ Project Summary

A brief overview of the Pulse platform, its goals, and key capabilities.

## 🗒️ Transcript

All major user flows (call setup, room joining, messaging, file sharing) are captured in the sequence diagrams throughout the documentation.

## 📁 Workspace

The repository structure:

- `client/` – React Vite frontend.
- `server/` – Express backend, Socket.IO, Mediasoup.
- `README.md` – Project documentation.
- `.env` files – environment configuration for server and client.

## 🔧 Sync MongoDB Indexes

```bash
# Sync MongoDB indexes (run once)
cd server
npm run sync-indexes
```

---

## 🔌 API Endpoints Reference

| Module | Base Path | Key Endpoints & Descriptions |
| :--- | :--- | :--- |
| **Auth** | `/api/auth` | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout` |
| **Users** | `/api/users` | `GET /me`, `PUT /profile`, `GET /search`, `PUT /avatar` |
| **Workspaces** | `/api/workspaces` | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `POST /:id/members` |
| **Rooms** | `/api/rooms` | `POST /`, `GET /`, `POST /:id/join`, `POST /:id/leave`, `PUT /:id/lock` |
| **Conversations** | `/api/conversations` | `POST /`, `GET /`, `GET /:id` |
| **Messages** | `/api/messages` | `POST /`, `GET /:conversationId`, `DELETE /:id` |
| **Threads** | `/api/threads` | `POST /:messageId/reply`, `GET /:messageId` |
| **Scheduled Messages** | `/api/scheduled-messages` | `POST /`, `GET /`, `DELETE /:id` |
| **Friends** | `/api/friends` | `POST /request`, `PUT /accept`, `PUT /block`, `GET /` |
| **Groups** | `/api/groups` | `POST /`, `PUT /:id`, `POST /:id/members`, `DELETE /:id` |
| **Calls** | `/api/calls` | `POST /initiate`, `POST /end`, `GET /history` |
| **Files** | `/api/files` | `POST /upload`, `GET /download/:id`, `GET /` |
| **Knowledge Base** | `/api/knowledge` | `POST /articles`, `GET /articles`, `GET /articles/:id` |
| **AI Smart Search** | `/api/ai` | `POST /search`, `POST /suggest` |
| **Notifications** | `/api/notifications` | `GET /`, `PUT /:id/read`, `PUT /preferences` |
| **Presence** | `/api/presence` | `GET /online`, `POST /heartbeat` |
| **WebRTC / ICE** | `/api/webrtc` | `GET /ice-servers` |
| **Security Keys** | `/api/keys` | `GET /public-key`, `POST /verify` |
| **Health Check** | `/api/health` | `GET /` |

---

## 🔄 Socket.IO Realtime Events

| Category | Event Names | Payload / Behavior |
| :--- | :--- | :--- |
| **Chat & Threads** | `send-message`, `message-received`, `typing`, `stop-typing` | Real-time chat & typing indicators |
| **Calls & SFU** | `call:initiate`, `call:accept`, `call:reject`, `call:end` | Signaling for 1:1 and room calls |
| **Mediasoup SFU** | `createTransport`, `connectTransport`, `produce`, `consume` | Media stream transport orchestration |
| **Presence** | `user:online`, `user:offline`, `presence:sync` | Heartbeat & live online status sync |
| **Whiteboard** | `draw`, `clear`, `undo` | Multi-user canvas drawing stroke synchronization |
| **Friends** | `friend:request`, `friend:accepted` | Real-time social graph updates |

---

---

## 🔑 Key Architecture Decisions

1. **Monolith Server (not microservices)** — Single Express server handles REST + Socket.IO + Mediasoup. Simpler deployment while still being scalable via Redis pub/sub for horizontal Socket.IO scaling.
2. **Feature-Based Frontend** — Client uses `features/` directory pattern where each feature (auth, chat, rooms, etc.) has its own `api/`, `hooks/`, `components/`, and `store/` subdirectories.
3. **Mediasoup SFU** — Uses Selective Forwarding Unit (not MCU) for video calls. Media streams are forwarded, not mixed — better scalability and lower server CPU.
4. **Zustand over Redux** — Lightweight state management. Auth, socket, theme, and UI state managed via Zustand stores.
5. **React Query for Server State** — All API data fetching uses `@tanstack/react-query` for caching, background refetching, and optimistic updates.
6. **GridFS for File Storage** — Files stored in MongoDB GridFS (no external S3 dependency for development). Can be swapped to S3 for production.
7. **JWT Dual Token** — Access token (short-lived) + Refresh token (long-lived, httpOnly cookie) pattern for secure auth.

---

## 📝 Available Scripts

### Server

| Script                   | Command                             | Description                      |
| ------------------------ | ----------------------------------- | -------------------------------- |
| `npm run dev`          | `nodemon src/server.js`           | Start dev server with hot-reload |
| `npm start`            | `node src/server.js`              | Start production server          |
| `npm run sync-indexes` | `node src/scripts/syncIndexes.js` | Sync MongoDB indexes             |

### Client

| Script              | Command          | Description                   |
| ------------------- | ---------------- | ----------------------------- |
| `npm run dev`     | `vite`         | Start Vite dev server (:5173) |
| `npm run build`   | `vite build`   | Build for production          |
| `npm run preview` | `vite preview` | Preview production build      |
| `npm run lint`    | `eslint .`     | Lint all files                |

---

## 🐛 Problems I Solved

During development, I encountered and resolved several complex full-stack and real-time system challenges:

---

### 1. 🔴 CORS Errors Between Client and Server
**Problem:** The React frontend (`:5173`) was blocked from communicating with the Express backend (`:5000`) by browser cross-origin security policies, causing failed REST requests and blocked credential cookies.  
**Solution:** Configured `cors` middleware in Express with an explicit origin whitelist (`CLIENT_URL`), enabling `credentials: true` so HTTP-only refresh tokens and authorization headers pass smoothly across origins.

---

### 2. 🔐 JWT Authentication Pipeline Wireup
**Problem:** After logging in, protected API endpoints returned `401 Unauthorized`. The Axios interceptors, Zustand `authStore`, and JWT verification middleware were disconnected.  
**Solution:** Wired Axios request interceptors to auto-inject `Authorization: Bearer <token>` from the Zustand store. Corrected JWT extraction logic in `auth.middleware.js` and ensured the token store state updates prior to client routing.

---

### 3. 📂 File Upload Crashes (Multer / MongoDB GridFS)
**Problem:** Uploading files crashed the Express server due to deprecated parameter signatures in `multer-gridfs-storage` and GridFS bucket initialization timing.  
**Solution:** Refactored `upload.middleware.js` to use promise-based GridFS storage setup, verified bucket initialization before file streaming, and stored explicit GridFS `fileId` references in the `File` model.

---

### 4. 🔌 Socket.IO Server Crashing on Call Events
**Problem:** Async errors and unhandled promise rejections in `call.socket.js` brought down the entire Socket.IO process whenever signaling failed.  
**Solution:** Enclosed all async socket handlers in try-catch guards, sanitized payload validation, and implemented `socket.emit('error', ...)` notifications so clients receive clean feedback without crashing the server.

---

### 5. 🛠️ Mediasoup WebRTC Transport Duplicate Connect Failures
**Problem:** Re-initiating WebRTC media streams triggered `connect() already called` errors in Mediasoup, causing client media freeze during reconnects.  
**Solution:** Made `connectTransport` handlers idempotent on both client and server sides. Tracked transport state transitions to skip redundant connect invocations gracefully.

---

### 6. 🧭 SPA Client Routing 404 & Case-Sensitivity
**Problem:** Direct URL navigation to `/dashboard` or `/rooms` threw 404 errors on Vite dev server and case-sensitive file imports broke on Linux deployment environments.  
**Solution:** Ensured `historyApiFallback` is active in Vite, normalized all module import paths to match exact file casing, and defined explicit fallback routes in React Router.

---

### 7. 👥 Dual-Sided Socket Updates for Friend Requests
**Problem:** Accepting a friend request persisted changes in MongoDB but failed to notify the requesting user until a hard browser refresh.  
**Solution:** Emitted targeted `friend:accepted` Socket.IO events to both user rooms (`user:{id}`), triggering React Query cache invalidation for real-time UI synchronization.

---

### 8. 🔍 AI Smart Search Modal Backdrop Scrim & Stacking
**Problem:** Opening the AI Smart Search palette rendered a visually transparent modal background that allowed header controls to intercept clicks and visually clip behind floating UI elements.  
**Solution:** Added a fixed backdrop scrim (`bg-slate-950/70` + `backdrop-blur-md`) with high z-index isolation (`z-50`), ensuring clean visual hierarchy and preventing backdrop click bleed.

---

### 9. 🎙️ Meeting Creation Wizard & Direct Shareable Invites
**Problem:** Meeting room creation was rigid, offering no customization (security locks, room code, participant caps) or easy direct invite mechanisms for callers.  
**Solution:** Built a multi-step Meeting Creation Wizard that generates 8-character unique room codes and shareable direct URLs (`/room/:code`) with 1-click clipboard copy functionality and toast feedback.

---

### 10. 🔔 Notification Hub Container Clipping & Flex-Wrap Layout
**Problem:** Filter tabs and preference toggles in the Notifications Hub bled past container boundaries on smaller screens, causing awkward horizontal scrollbars.  
**Solution:** Added `flex-wrap`, scroll-containment rules, and responsive padding across the notification hub layout to ensure seamless mobile and desktop rendering.

---

### 11. 🎨 Accessibility & High-Contrast Visual Compliance (WCAG 2.1)
**Problem:** Low-contrast typography (`text-slate-400` on light cards) created poor readability on the Landing Page and Room cards under bright lighting.  
**Solution:** Conducted a typography contrast audit, raising text contrast levels to `text-slate-800` / `text-slate-200` to guarantee WCAG 2.1 compliance while keeping glassmorphism aesthetics.

---

### 12. 🏢 Workspace Multi-Tenancy & Channel Segmentation
**Problem:** Messages and rooms leaked across global scope without clean team/workspace isolation.  
**Solution:** Modeled `Workspace` and `Role` entities in MongoDB, scoping chat conversations, rooms, and file access to authorized workspace members and roles (Admin, Moderator, Member).

---

### 13. 🔒 End-to-End Encryption (E2EE) & Client-Side Key Management
**Problem:** Plaintext messaging over WebSockets exposed payload data to intermediary nodes, and server-side DB storage posed data privacy risks for sensitive conversations.  
**Solution:** Built a zero-knowledge E2EE pipeline using the Web Crypto API (AES-256-GCM / ECDH) via `EncryptionProvider`. Payload encryption occurs on the client prior to Socket.IO/REST dispatch, ensuring only ciphertexts are saved in MongoDB.

---

### 14. 🤖 AI Thread Summarization & Natural Language Context Synthesis
**Problem:** Users returning to active channels with long unread message threads spent significant time scrolling to catch up on key decisions.  
**Solution:** Built an AI summarization endpoint (`POST /api/ai/summarize`) and client UI triggers to condense multi-message conversation streams into structured bullet-point digests on demand.

---


---

##  Which System Design Should I Choose?

**Answer: An SFU‑based (Selective Forwarding Unit) real‑time architecture** with a separate signalling layer, collaborative data channels, and cloud‑native storage.

- **Why not P2P mesh?** Works only for 2‑3 participants. Bandwidth and CPU explode with every new peer (each peer encodes/decodes N‑1 streams).
- **Why not MCU (Multipoint Control Unit)?** Mixing all streams on the server is CPU‑intensive and adds latency.
- **SFU (mediasoup / Janus / Pion)** forwards streams without transcoding, scales well, and keeps latency low. It’s the standard for modern conferencing apps (Google Meet, Zoom).

**High‑level technology stack:**

- **Client:** React (or Next.js) + WebRTC APIs + Canvas/SVG whiteboard library.
- **Signalling & real‑time data:** Socket.io (WebSockets) for control messages, chat, whiteboard sync, file‑share notifications.
- **Media server (SFU):** mediasoup (Node.js) – robust, multi‑stream, simulcast, SVC support.
- **TURN/STUN:** coturn (self‑hosted) or a cloud relay service.
- **Backend API:** Node.js (Express/Fastify) for REST/GraphQL – authentication, room management, file metadata.
- **Database:** PostgreSQL (users, rooms, file records) + Redis (pub/sub for signalling scale‑out, ephemeral room state).
- **File storage:** Amazon S3 (or MinIO) – chunked uploads via pre‑signed URLs.
- **Auth:** JWT + OAuth2 (Google, GitHub) – sessions stored in Redis.
- **Encryption:** DTLS‑SRTP (WebRTC media) + TLS (signalling & data) + optional E2E encryption for whiteboard/file content via AES‑GCM.

---

## 📄 License

ISC