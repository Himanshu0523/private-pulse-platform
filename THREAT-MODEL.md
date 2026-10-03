# Threat Model & Security Boundaries

This document defines the formal threat model, asset taxonomy, trust boundaries, threat actors, and mitigations implemented in Pulse.

---

## 1. Asset Classification

| Asset | Confidentiality | Integrity | Availability | Storage Location |
|---|---|---|---|---|
| **Message Plaintext** | Critical | Critical | High | Client memory only |
| **Message Ciphertext** | Low | Critical | High | MongoDB |
| **Conversation Keys** | Critical | Critical | High | Client IndexedDB |
| **User Password Hashes** | Critical | Critical | High | MongoDB (Argon2id) |
| **Refresh Tokens** | Critical | Critical | High | Redis (Token Family lineage) |
| **Webhook Secrets** | Critical | Critical | High | MongoDB (AES-256-GCM encrypted) |

---

## 2. Threat Actors & Capabilities

1. **Passive Network Eavesdropper**: Intercepts packets over public Wi-Fi or transit networks.
   - *Mitigation*: HTTPS/TLS 1.3 for REST/WSS, DTLS-SRTP for WebRTC streams.
2. **Malicious / Compromised Server Operator**: Has physical or root access to MongoDB and server filesystem.
   - *Mitigation*: Server holds only ciphertext message blobs and random IVs. Plaintext decryption keys are never transmitted to server.
3. **Malicious Workspace Member**: Authenticated participant within a workspace channel.
   - *Mitigation*: Channel-level role-based access control (RBAC), private channel isolation, immutable compliance logging.
4. **Adversary with Replayed Refresh Token**:
   - *Mitigation*: Token-family lineage rotation. Detecting an old token ID immediately invalidates all active sessions for that user across all devices.

---

## 3. Threat Analysis & Mitigations (STRIDE Matrix)

| Threat Type | Vector / Scenario | Countermeasure & Implementation |
|---|---|---|
| **Spoofing** | Forged GitHub webhook event | `X-Hub-Signature-256` HMAC validation against shared repository secret. |
| **Tampering** | Altering message ciphertext in transit | AES-GCM provides authenticated encryption with 128-bit authentication tag. |
| **Repudiation** | Denying workspace invitation or role change | Immutable audit log stored in `ComplianceLog` collection with timestamp. |
| **Information Disclosure** | Database dump exposing messages | Message bodies and files are stored as ciphertext encrypted with client-side keys. |
| **Denial of Service** | Flooding WebSocket gateway or API | `express-rate-limit`, maximum WebSocket payload caps (64 KB), connection rate limiters. |
| **Elevation of Privilege** | Normal user requesting admin channel mutation | Strict middleware validation checking user membership and role permissions per route. |

---

## 4. Known Boundaries & Limitations

- **XSS Vulnerability**: If malicious JavaScript executes in the user's browser context, it could access IndexedDB keys. Mitigations include strict Content Security Policy (CSP), sanitization of rendered markdown, and absence of `eval()`.
- **Server Metadata Visibility**: The server can observe when messages are sent, the approximate size of the payload, and which users are present in a channel.
- **AI Processing**: AI summaries require decrypted client text to be processed. This feature is opt-in and restricted to explicitly triggered user actions.
