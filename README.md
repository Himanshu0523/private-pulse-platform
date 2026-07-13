# Pulse — Real-Time Communication Platform

A production-grade, full-stack real-time communication application featuring **video/audio calls**, **group/private chat**, **screen sharing**, **collaborative whiteboard**, **file sharing**, and **friend management** — built with a scalable MVC architecture.

---

## 📌 Tech Stack

| Layer              | Technology                                                            |
| ------------------ | --------------------------------------------------------------------- |
| **Frontend** | React 19, Vite 8, TailwindCSS 4, Zustand, React Query, React Router 7 |
| **Backend**  | Node.js, Express 5, Socket.IO 4, Mediasoup (SFU)                      |
| **Database** | MongoDB (Mongoose 9) + GridFS (file storage)                          |
| **Cache**    | Redis (ioredis) — Socket pub/sub & session caching                   |
| **Auth**     | JWT (Access + Refresh tokens), bcryptjs                               |
| **Realtime** | Socket.IO (chat, presence, signaling), Mediasoup (WebRTC SFU)         |
| **Logging**  | Winston + Morgan                                                      |
| **Metrics**  | prom-client (Prometheus compatible)                                   

## SERVER CONFIGURATION
PORT=3006
NODE_ENV=development
APP_NAME=NotificationService
APP_URL=http://localhost:3006


## DATABASE CONFIGURATION
MONGODB_URI=mongodb://localhost:27017/notification_service
MONGODB_TEST_URI=mongodb://localhost:27017/notification_service_test
MONGODB_USER=
MONGODB_PASSWORD=


## REDIS CONFIGURATION
REDIS_URL=redis://localhost:6379
REDIS_PASSWORD=
REDIS_DB=0
REDIS_KEY_PREFIX=notification:


## JWT CONFIGURATION
JWT_SECRET=your-jwt-secret-key-change-this-in-production
JWT_EXPIRY=7d


## MICROSERVICES CONFIGURATION
USER_SERVICE_URL=http://localhost:3002
POST_SERVICE_URL=http://localhost:3003
FEED_SERVICE_URL=http://localhost:3004
AUTH_SERVICE_URL=http://localhost:3001


## Service Timeouts
SERVICE_TIMEOUT=5000
SERVICE_RETRY_ATTEMPTS=3
SERVICE_RETRY_DELAY=1000


## EMAIL CONFIGURATION
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-specific-password
SMTP_FROM="Notification Service <noreply@yourapp.com>"


## PUSH NOTIFICATIONS - FIREBASE
FIREBASE_PROJECT_ID=your-firebase-project-id
FIREBASE_PRIVATE_KEY=your-private-key-with-newlines
FIREBASE_CLIENT_EMAIL=firebase-adminsdk@your-project.iam.gserviceaccount.com


## PUSH NOTIFICATIONS - APNS
APNS_KEY_ID=your-key-id
APNS_TEAM_ID=your-team-id
APNS_BUNDLE_ID=com.yourcompany.app
APNS_KEY=your-p8-key-with-newlines
APNS_ENVIRONMENT=development


## QUEUE CONFIGURATION
BULL_REDIS_URL=redis://localhost:6379
BULL_PREFIX=bull
BULL_DEFAULT_ATTEMPTS=3
BULL_DEFAULT_BACKOFF_DELAY=1000
BULL_DEFAULT_TIMEOUT=30000


## NOTIFICATION SETTINGS
DEFAULT_PAGE_SIZE=20
MAX_PAGE_SIZE=100
ARCHIVE_DAYS=30
DELETE_DAYS=90


## LOGGING CONFIGURATION
LOG_LEVEL=info
LOG_DIR=./logs


## FEATURE FLAGS
ENABLE_EMAIL_NOTIFICATIONS=true
ENABLE_PUSH_NOTIFICATIONS=true
ENABLE_SMS_NOTIFICATIONS=false
ENABLE_WEBSOCKET=true
ENABLE_DIGEST_EMAILS=true
ENABLE_AUTO_CLEANUP=true


## SECURITY CONFIGURATION
CORS_ORIGIN=*
CORS_CREDENTIALS=true
HELMET_ENABLED=true
COMPRESSION_ENABLED=true


## TESTING CONFIGURATION
TEST_TIMEOUT=30000
TEST_DATABASE_URL=mongodb://localhost:27017/notification_service_test
TEST_REDIS_URL=redis://localhost:6379/1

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

## 🔌 API Endpoints

| Module                  | Base Path              | Key Endpoints                                                                     |
| ----------------------- | ---------------------- | --------------------------------------------------------------------------------- |
| **Auth**          | `/api/auth`          | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`          |
| **Users**         | `/api/users`         | `GET /me`, `PUT /profile`, `GET /search`, `PUT /avatar`                   |
| **Rooms**         | `/api/rooms`         | `POST /`, `GET /`, `POST /:id/join`, `POST /:id/leave`, `PUT /:id/lock` |
| **Messages**      | `/api/messages`      | `POST /`, `GET /:conversationId`, `DELETE /:id`                             |
| **Conversations** | `/api/conversations` | `POST /`, `GET /`                                                             |
| **Friends**       | `/api/friends`       | `POST /request`, `PUT /accept`, `PUT /block`, `GET /`                     |
| **Groups**        | `/api/groups`        | `POST /`, `PUT /:id`, `POST /:id/members`, `DELETE /:id`                  |
| **Calls**         | `/api/calls`         | `POST /initiate`, `POST /end`                                                 |
| **Files**         | `/api/files`         | `POST /upload`, `GET /download/:id`, `GET /`                                |
| **Notifications** | `/api/notifications` | `GET /`, `PUT /:id/read`                                                      |
| **Presence**      | `/api/presence`      | `GET /online`                                                                   |
| **WebRTC**        | `/api/webrtc`        | `GET /ice-servers`                                                              |
| **Health**        | `/api/health`        | `GET /`                                                                         |

---

## 🔄 Socket.IO Events

| Namespace            | Key Events                                                          |
| -------------------- | ------------------------------------------------------------------- |
| **Chat**       | `send-message`, `message-received`, `typing`, `stop-typing` |
| **Calls**      | `call:initiate`, `call:accept`, `call:reject`, `call:end`   |
| **Signaling**  | `offer`, `answer`, `ice-candidate`                            |
| **Presence**   | `user:online`, `user:offline`                                   |
| **Mediasoup**  | `createTransport`, `connectTransport`, `produce`, `consume` |
| **Whiteboard** | `draw`, `clear`, `undo`                                       |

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

During development, I encountered and fixed several real-world full-stack challenges:

---

### 1. 🔴 CORS Errors Between Client and Server

**Problem:** The React frontend (`:5173`) was blocked from communicating with the Express server (`:5000`) by the browser's cross-origin policy — every API request failed with a CORS error.

**Solution:** Configured the `cors` middleware in Express with an explicit origin whitelist using `CLIENT_URL` from `.env`, and enabled `credentials: true` so the refresh token cookie could pass through across origins.

---

### 2. 🔐 JWT Auth Pipeline Broken End-to-End

**Problem:** After a successful login, all protected API routes returned `401 Unauthorized`. The `useAuth` hook, Zustand `authStore`, and Axios interceptors were not wired correctly — the token was stored but never attached to outgoing requests.

**Solution:** Fixed the Axios instance to read the access token from `authStore` and attach it as `Authorization: Bearer <token>`. Corrected `auth.middleware.js` to properly extract and verify the JWT, and ensured the login response updated the store *before* any redirect happened.

---

### 3. 📂 File Upload Crashing (Multer / GridFS Mismatch)

**Problem:** File uploads crashed the server immediately. The `multer-gridfs-storage` engine was configured with the wrong API signature — the `cb()` callback was being called with incorrect arguments, causing an unhandled exception.

**Solution:** Rewrote `upload.middleware.js` using the correct `multer-gridfs-storage` API, aligned the bucket name with the GridFS configuration, and ensured the `File` model stored the correct `gridFsId` reference returned after the upload.

---

### 4. 🔌 Socket.IO Server Crashing on Call Events

**Problem:** The `call.socket.js` handler was bringing down the Socket.IO server whenever certain call events fired. The root cause was unhandled promise rejections inside async socket handlers, combined with service methods that weren't exported correctly from the MVC layer.

**Solution:** Wrapped all async socket event handlers in `try/catch` blocks, fixed the missing exports in the call service, and added proper `socket.emit('error', ...)` feedback so the client is notified of failures instead of the server silently crashing.

---

### 5. 🧭 Frontend Routes Returning 404

**Problem:** Navigating directly to `/dashboard` or `/rooms` returned a 404 error. React Router was configured, but import paths in `App.jsx` had incorrect casing (e.g., `Dashboard` vs `dashboard`), and some route definitions were missing from `router.jsx`.

**Solution:** Fixed all case-sensitive import paths (a common issue between Windows and Linux filesystems), added the missing route definitions, and confirmed the Vite dev server's `historyApiFallback` setting was active for SPA routing.

---

### 6. 🎨 TailwindCSS Classes Not Applying

**Problem:** After installing TailwindCSS, no styles appeared — the app rendered completely unstyled. The build output contained zero Tailwind utilities.

**Solution:** Corrected the `content` paths in `tailwind.config.js` to match the actual source file structure, confirmed the `@tailwind base/components/utilities` directives were present in `index.css`, and verified PostCSS was properly configured in `vite.config.js`.

---

### 7. 👥 Friend Requests Not Updating UI in Real-Time

**Problem:** When a user accepted a friend request, the other user's UI had no idea — it only refreshed on a full page reload. The `friend.controller.js` was saving to the DB but never emitting any Socket.IO event.

**Solution:** Added Socket.IO emissions inside the friend service — after accepting a request, the server now emits `friend:accepted` to both users' personal rooms (`user:{userId}`), triggering a React Query cache invalidation on both sides for instant UI updates.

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