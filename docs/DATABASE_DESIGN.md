# Private Pulse Platform — Database Design & Data Modeling

This document outlines the data architecture, entity relationships, indexing strategies, and caching models implemented in **Private Pulse Platform**.

---

## 1. High-Level Entity-Relationship Concept (ERD)

```mermaid
erDiagram
    USER ||--o{ MESSAGE : sends
    USER ||--o{ CONVERSATION : participates
    USER ||--o{ WORKSPACE : belongs_to
    CONVERSATION ||--|{ MESSAGE : contains
    MESSAGE ||--o{ THREAD_REPLY : has
    MESSAGE ||--o{ ATTACHMENT : includes
    WORKSPACE ||--o{ CONVERSATION : scopes
    WORKSPACE ||--o{ WORKSPACE_INTEGRATION : connects
    USER ||--o{ USER_INTEGRATION_CREDENTIAL : owns
    WORKSPACE_INTEGRATION ||--o{ INTEGRATION_EVENT : ingests
    WORKSPACE_INTEGRATION ||--o{ INTEGRATION_ROUTING_RULE : configures
    INTEGRATION_EVENT ||--o| MESSAGE : renders_as

    USER {
        string _id PK
        string email UK
        string username
        string passwordHash
        string passwordHashAlgo "bcrypt | argon2id"
        string avatarUrl
        string status
        date lastSeen
    }

    CONVERSATION {
        string _id PK
        string type "direct | group | workspace"
        string workspaceId FK
        array participants FK
        date updatedAt
    }

    MESSAGE {
        string _id PK
        string conversationId FK
        string senderId FK
        string senderType "USER | INTEGRATION | SYSTEM"
        string encryptedContent
        object integrationMeta
        string integrationEventId FK
        array attachments
        boolean isThreadParent
        date createdAt
    }

    THREAD_REPLY {
        string _id PK
        string parentMessageId FK
        string senderId FK
        string encryptedContent
        date createdAt
    }

    WORKSPACE_INTEGRATION {
        string _id PK
        string workspaceId FK
        string integrationKey FK
        string status "ACTIVE | INACTIVE | PAUSED | ERROR"
        object config
        date createdAt
    }

    USER_INTEGRATION_CREDENTIAL {
        string _id PK
        string userId FK
        string provider
        string credentialType "OAUTH2_TOKEN | API_KEY | WEBHOOK_SECRET"
        string encryptedData "AES-256-GCM cipher"
        string iv
        string tag
        date createdAt
    }

    INTEGRATION_EVENT {
        string _id PK
        string workspaceIntegrationId FK
        string idempotencyKey UK
        string eventType
        string provider
        object payload
        string status "PENDING | PROCESSED | FAILED"
        date createdAt
    }

    INTEGRATION_ROUTING_RULE {
        string _id PK
        string workspaceId FK
        string repository
        string eventType
        string targetChannelId FK
        boolean enabled
        date createdAt
    }
```

---

## 2. Key Collection Schema Patterns

### `users` Collection
- `email` (indexed, unique): Account authentication identifier.
- `username` (indexed): Display handle.
- `passwordHashAlgo`: `'bcrypt'` or `'argon2id'` for lazy hashing migration.
- `status`: Online presence state (`'online'`, `'away'`, `'offline'`).

### `messages` Collection
- **Compound Index**: `{ conversationId: 1, createdAt: -1 }` (Optimized for instant reverse-chronological message paging).
- `senderType`: `'USER'`, `'INTEGRATION'`, or `'SYSTEM'`.
- `integrationMeta`: Stores normalized title, summary, actionUrl, repository, author metadata for GitHub / webhook cards.
- `integrationEvent`: Reference to `IntegrationEvent` document.

### `workspace_integrations` Collection
- **Index**: `{ workspaceId: 1, integrationKey: 1 }` (Unique compound per workspace).
- Encapsulates workspace integration state, enabled status, and provider configuration.

### `user_integration_credentials` Collection
- **Index**: `{ userId: 1, provider: 1 }`
- `encryptedData`, `iv`, `tag`: AES-256-GCM cipher data protecting access tokens, OAuth tokens, and secrets.

### `integration_events` Collection
- **Unique Index**: `{ idempotencyKey: 1 }` (Guarantees zero duplicate event ingestions).
- **Compound Index**: `{ workspaceIntegrationId: 1, createdAt: -1 }`

### `integration_routing_rules` Collection
- **Compound Index**: `{ workspaceId: 1, repository: 1, eventType: 1 }`

---

## 3. Caching & Memory Layer (Redis Topology)

```
┌─────────────────────────────────────────────────────────────┐
│                    Upstash Redis Cluster                    │
├──────────────────────────────┬──────────────────────────────┤
│      Presence Caching        │      BullMQ Worker Queues    │
│                              │                              │
│  Key: user:presence:{id}     │  Queue: integration:ingest   │
│  TTL: 60s (heartbeat check)  │  Queue: integration:process  │
├──────────────────────────────┼──────────────────────────────┤
│      Session & Lineage       │      Socket.IO Adapter       │
│                              │                              │
│  Key: refresh:{familyId}     │  Pub/Sub Channel: socket.io  │
│  Key: sessions:{userId}      │  Cross-node event sync       │
└──────────────────────────────┴──────────────────────────────┘
```

1. **User Online Status Cache**:
   - `HSET user:presence:<userId> status "online" timestamp <epoch>`
   - Prevents database read saturation when 100s of users view active member lists.

2. **Refresh Token Lineage**:
   - `refresh:<familyId>` tracks token lineage family validity. Reuse detection purges entire family instantly.

3. **BullMQ Integration Processing**:
   - Manages asynchronous webhook job queues (`integration:ingest`, `integration:process`, `integration:deliver`, `integration:retry`).

---

## 4. Database Performance & Indexing Strategy

- **`messages`**: `{ conversationId: 1, createdAt: -1 }`, `{ senderType: 1 }`
- **`conversations`**: `{ participants: 1, updatedAt: -1 }`
- **`users`**: `{ email: 1 }` (Unique), `{ username: 1 }`
- **`integration_events`**: `{ idempotencyKey: 1 }` (Unique), `{ workspaceIntegrationId: 1, createdAt: -1 }`
- **`integration_routing_rules`**: `{ workspaceId: 1, repository: 1, eventType: 1 }`
- **`user_integration_credentials`**: `{ userId: 1, provider: 1 }`

---

*Architected and maintained by Himanshu (`https://github.com/Himanshu0523`).*
