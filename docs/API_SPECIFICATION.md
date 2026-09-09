# Private Pulse Platform — API & Real-Time Event Specification

This specification documents the RESTful API standards, response envelopes, request context protocols, and real-time Socket.IO event interfaces powering **Private Pulse Platform**.

---

## 1. REST API Endpoint Overview

### Base URLs
- **Production**: `https://private-pulse-platform-backend.onrender.com/api`
- **Development**: `http://localhost:5000/api`

### Standard Response Envelope
All API endpoints return JSON conforming to a standardized envelope format:

```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully",
  "meta": {
    "requestId": "req_8f9a2b1c4d",
    "timestamp": "2026-09-09T02:45:00Z"
  }
}
```

---

## 2. API Endpoint Matrix

### 🔑 Authentication, Passkeys & Session (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new account with HIBP check & Argon2id hash | No |
| `POST` | `/api/auth/login` | Authenticate user & evaluate device anomaly fingerprint | No |
| `POST` | `/api/auth/refresh-token` | Rotate refresh token family with reuse detection | No |
| `POST` | `/api/auth/signout-everywhere` | Revoke all active session families for user | Yes |
| `POST` | `/api/auth/logout` | Revoke active session & clear cookies | Yes |
| `GET` | `/api/auth/me` | Fetch active authenticated user profile | Yes |
| `POST` | `/api/auth/2fa/setup` | Generate TOTP 2FA secret & QR code | Yes |
| `POST` | `/api/auth/2fa/verify` | Activate 2FA on account | Yes |
| `POST` | `/api/auth/2fa/disable` | Disable 2FA with password confirmation | Yes |
| `POST` | `/api/auth/verify-2fa-login` | Verify TOTP code during 2FA login | No |
| `GET` | `/api/auth/passkeys/register-options` | Generate WebAuthn passkey registration challenge | Yes |
| `POST` | `/api/auth/passkeys/register-verify` | Verify and save WebAuthn passkey credential | Yes |
| `GET` | `/api/auth/passkeys/login-options` | Generate WebAuthn passkey authentication challenge | No |
| `POST` | `/api/auth/passkeys/login-verify` | Verify passkey signature and authenticate user | No |

### 🔌 Enterprise Integration Platform (`/api/integrations` & `/api/webhooks`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/integrations/catalog` | List all available catalog integrations (GitHub, Sentry, etc.) | Yes |
| `GET` | `/api/integrations/catalog/:key` | Get detailed catalog spec and capabilities | Yes |
| `POST` | `/api/integrations/workspace` | Connect an integration to a workspace | Yes |
| `GET` | `/api/integrations/workspace` | List active workspace integrations | Yes |
| `DELETE` | `/api/integrations/workspace/:id` | Disconnect workspace integration | Yes |
| `GET` | `/api/integrations/github/auth-url` | Generate GitHub OAuth authorize URL with CSRF state token | Yes |
| `GET` | `/api/integrations/github/callback` | Exchange OAuth code for encrypted tokens & activate connection | No (State) |
| `POST` | `/api/integrations/actions` | Execute outbound provider action (`approve_pr`, `merge_pr`, etc.) | Yes |
| `POST` | `/api/integrations/credentials` | Save AES-256-GCM encrypted API key / token credential | Yes |
| `GET` | `/api/integrations/credentials` | List saved user integration credentials | Yes |
| `POST` | `/api/integrations/routing` | Create event routing rule (repo -> channel mapping) | Yes |
| `GET` | `/api/integrations/routing` | List workspace routing rules | Yes |
| `PUT` | `/api/integrations/routing/:id` | Update routing rule configuration | Yes |
| `DELETE` | `/api/integrations/routing/:id` | Delete routing rule | Yes |
| `GET` | `/api/integrations/events` | Query processed integration event audit history | Yes |
| `POST` | `/api/integrations/custom-webhooks` | Create custom generic webhook (64-char secret URL) | Yes |
| `POST` | `/api/integrations/custom-webhooks/:id/rotate` | Rotate secretId for custom webhook URL | Yes |
| `DELETE` | `/api/integrations/custom-webhooks/:id` | Revoke custom webhook connection | Yes |
| `POST` | `/api/webhooks/github` | Ingest GitHub webhook payload (HMAC SHA-256 verified) | Signature |
| `POST` | `/api/webhooks/sentry` | Ingest Sentry incident alert webhook | Optional Sig |
| `POST` | `/api/webhooks/custom/:secretId` | Ingest generic webhook from external apps (Jenkins, scripts) | SecretId |


### 🛡️ Compliance, Data Residency & GDPR (`/api/users` & `/api/compliance`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `DELETE` | `/api/users/me/delete-account` | Execute 11-step cascade account deletion | Yes |
| `GET` | `/api/users/me/export` | Download full GDPR ZIP data archive (JSON + CSV) | Yes |
| `GET` | `/api/compliance/residency` | Retrieve current user data region & migration status | Yes |
| `POST` | `/api/compliance/residency/migrate` | Request a 30-day regional data migration | Yes |
| `GET` | `/api/compliance/dashboard` | Admin dashboard compliance metrics | Yes |

### 🔍 Vector & Advanced Search (`/api/search`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/search/semantic` | Pinecone vector similarity search over messages | Yes |
| `GET` | `/api/search/advanced` | Multi-filter search (sender, dates, files, links, mentions) | Yes |
| `GET` | `/api/search/autocomplete` | Real-time search query & username autocompletion | Yes |
| `GET` | `/api/search/analytics` | Search term performance, zero-results, & latency metrics | Yes |

### 🤖 AI Engine Features (`/api/ai`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/ai/messages/:messageId/smart-replies` | Generate 3 context-aware quick reply choices | Yes |
| `POST` | `/api/ai/summarize/:conversationId` | Summarize long chat conversations via Groq Llama-3 | Yes |
| `POST` | `/api/ai/compose` | Rewrite message with custom tone/style | Yes |

### 💬 Messages & Conversations (`/api/messages` & `/api/conversations`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/conversations` | Retrieve all active direct & group chats | Yes |
| `GET` | `/api/messages/:conversationId` | Paginated message fetch for a room | Yes |
| `POST` | `/api/messages` | Send an encrypted or plain chat message | Yes |
| `GET` | `/api/messages/:messageId/thread` | Fetch nested thread replies for a message | Yes |

### 📹 WebRTC & Mediasoup (`/api/webrtc`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/webrtc/router-capabilities` | Fetch Mediasoup Router RTP Capabilities | Yes |
| `POST` | `/api/webrtc/transport` | Create WebRtcTransport (Producer or Consumer) | Yes |
| `POST` | `/api/webrtc/produce` | Connect track producer to SFU worker | Yes |
| `POST` | `/api/webrtc/consume` | Connect track consumer for peer stream | Yes |

---

## 3. Real-Time Socket.IO Protocol Specification

### Event Channels
- `send_message` / `new_message`: Dispatch real-time chat payload to room participants.
- `event:created`: Broadcast normalized integration event payload to room participants.
- `typing_start` / `typing_stop`: Broadcast ephemeral typing state.
- `presence:update`: Notify connected peers of user online/away/offline state changes.
- `call:invite` / `call:answer` / `call:end`: WebRTC call signaling events.

---

*Architected and maintained by Himanshu (`https://github.com/Himanshu0523`).*

