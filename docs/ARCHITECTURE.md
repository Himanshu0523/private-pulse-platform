# Private Pulse Platform — Deep Dive System Architecture

This document provides an in-depth technical analysis of the system architecture, design decisions, security engineering, and performance trade-offs in **Private Pulse Platform**.

---

## 1. System Overview & Core Objectives

Private Pulse Platform is designed as an ultra-low latency, enterprise-grade real-time collaboration ecosystem. The primary design goals are:
- **Sub-100ms Media Latency**: Utilizing Selective Forwarding Units (SFU) via Mediasoup instead of Mesh topologies for multi-party voice/video calls.
- **Horizontal Gateway Scalability**: Socket.IO instances backed by Redis Pub/Sub adapters (`@socket.io/redis-adapter`).
- **Pinecone Vector Semantic Search**: Combining vector message embeddings with a 7-filter structural query builder.
- **AI Integration**: Context-aware 3-option smart replies and conversation summaries powered by Groq Llama-3 models.
- **Resilient Security & Compliance**: End-to-end encryption, AES-256-CBC data encryption at rest, 11-step GDPR cascade deletion, ZIP data export, 2FA TOTP (Speakeasy), and context-isolated request pipelines.

---

## 2. End-to-End System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Tier (Vercel Global Edge)"]
        ReactApp["Vite + React 18 SPA"]
        SocketEngine["Socket.IO Client Engine"]
        MediaDevice["Mediasoup RTP Device"]
    end

    subgraph API Gateway ["API Gateway Tier (Render)"]
        CORS["CORS & Request Context Isolation"]
        ExpressRouter["Express.js REST Engine"]
        AuthGuard["JWT, 2FA & CSRF Middleware"]
        CryptoService["AES-256 Encryption Service"]
    end

    subgraph Service Tier ["Microservices & Engines"]
        UserDeletion["GDPR Deletion Service"]
        VectorSearch["Pinecone Vector & Search Service"]
        SmartReplies["Groq AI Smart Reply Engine"]
        MediaSoupSFU["Mediasoup Worker (C++ Native SFU)"]
    end

    subgraph Persistence ["Persistence & Data Tier"]
        MongoDB[("MongoDB Atlas Primary Store")]
        RedisCache[("Upstash Redis Cache & PubSub")]
    end

    ReactApp -->|"REST HTTPS"| CORS
    CORS --> ExpressRouter --> AuthGuard --> CryptoService --> MongoDB
    SocketEngine <-->|"WSS Handshake + Events"| ExpressRouter
    MediaDevice <-->|"WebRTC Transport (RTP/RTCP)"| MediaSoupSFU
    ExpressRouter <-->|"Redis Adapter Pub/Sub Sync"| RedisCache
    VectorSearch <-->|"Vector Query"| MongoDB
    SmartReplies <-->|"Groq API"| ExpressRouter
```

---

## 3. WebRTC Media Architecture: Mesh vs. SFU Trade-off

### The Challenge
Pure Peer-to-Peer (Mesh) WebRTC requires $N \times (N-1)$ connections. In a group call with 6 participants, each client must encode and transmit 5 video streams, saturating client uplink bandwidth and CPU.

### The Solution: Selective Forwarding Unit (Mediasoup)
We implemented **Mediasoup SFU** at the server layer:
- **Producers**: Each client sends exactly **1 video stream** and **1 audio stream** to the SFU worker.
- **Consumers**: The SFU forwards incoming RTP streams to all other connected participants without re-encoding, reducing CPU overhead to near zero.

---

## 4. Vector Search & AI Engineering Architecture

1. **Embedding Generation (`embedding.service.js`)**: Converts chat text into normalized vector representations. Supports OpenAI `text-embedding-3-small` and lightweight local vector hashing fallback.
2. **Pinecone Vector Search (`vector-search.service.js`)**: Performs vector indexing and cosine-similarity queries over indexed messages.
3. **Advanced 7-Filter Engine (`advanced-search.service.js`)**: Combines vector text matching with MongoDB structured filters (sender, date ranges, attachments, media types, URLs, domain filters, and user mentions).
4. **Groq AI Smart Replies (`smartReplies.service.js`)**: Extracts recent conversation history context and prompts Groq Llama-3 models to generate 3 concise, human-like reply suggestions.

---

## 5. Compliance & Security Engineering

- **AES-256-CBC Field Encryption**: Sensitive attributes are transparently encrypted before database insertion and decrypted post-query via Mongoose hooks.
- **11-Step GDPR Cascade Deletion**: `user-deletion.service.js` removes all personal data, files, room memberships, call records, and notifications, generating an immutable audit log entry in `ComplianceLog`.
- **Data Portability (`dataExport.controller.js`)**: Article 20 compliant data export streaming JSON metadata and structured CSV files in a ZIP container.
- **Two-Factor Authentication (TOTP)**: Built using `speakeasy` and `qrcode`, issuing 8-digit backup codes and enforcing password-confirmation verification.

---

*Architected and maintained by Himanshu (`https://github.com/Himanshu0523`).*
