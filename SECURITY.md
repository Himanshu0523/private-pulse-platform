# Security Architecture & Disclosure

Pulse provides private collaboration for software engineering teams. This document specifies the cryptographic primitives, trust boundaries, data flows, and security model implemented across the platform.

---

## 1. Cryptographic Primitives & Specifications

| Component | Primitive / Standard | Implementation |
|---|---|---|
| **Message Encryption** | AES-GCM (256-bit key, 96-bit random IV per message) | Browser native Web Crypto API (`window.crypto.subtle`) |
| **File & Attachment Encryption** | AES-GCM-256 with client-side chunking | Web Crypto API prior to multipart upload |
| **Media Transport** | WebRTC DTLS-SRTP (RFC 5763 / RFC 5764) | Native browser WebRTC & Mediasoup SFU transport |
| **Authentication & Tokens** | JWT (HMAC-SHA256) & WebAuthn / Passkeys | Standard HTTP-only session cookies / Bearer headers |
| **Key Storage** | Client-side IndexedDB | Isolated to application origin in local browser sandbox |

---

## 2. Data Classification & Trust Boundaries

```text
User Browser (Web Crypto API)
   │
   ├── [1. Client Encryption] ─── Encrypted Ciphertext + Random IV
   │                                     │
   ▼                                     ▼
API / WebSocket Gateway ───────────► Database & Blob Storage (Ciphertext Only)
   │
   ├── [2. Server Metadata] ─────► User ID, Room ID, Timestamps, Routing Tags
```

### A. Client-Side Encrypted (Ciphertext Only on Server)
- Text message content and thread replies
- Uploaded file attachments and code snippets
- Interactive canvas and whiteboard drawing coordinates

### B. Server-Visible Operational Metadata
- User account authentication and profile identifiers (email, display name, avatar URL)
- Workspace, channel, and room membership rosters
- Message sequence counters and transmission timestamps
- WebRTC signaling envelopes (SDP offer/answer, ICE candidates)

### C. AI Summary & Processing Boundaries
- AI summarization is strictly opt-in and triggered on demand by authenticated team members.
- When an AI thread summary is requested, the client provides the decrypted conversation window to the processing endpoint solely for that operation.
- Raw message databases and backups remain ciphertext-at-rest.

---

## 3. Key Management & Lifecycle

1. **Key Generation**: Encryption keys are generated locally within the user's browser using `crypto.subtle.generateKey`.
2. **Key Storage**: Symmetric session keys are persisted in origin-restricted browser IndexedDB.
3. **Key Recovery**: Because keys reside on client devices, users must maintain an active session or an exported recovery key bundle to decrypt historical logs on a new device.
4. **Device Revocation**: Active sessions can be terminated from the Workspace Settings page, clearing remote session authorization tokens.

---

## 4. WebRTC Media Encryption

- Audio and video media channels utilize DTLS-SRTP encryption standard to WebRTC.
- Media streams between browser peers and the Mediasoup Selective Forwarding Unit (SFU) are encrypted in transit over UDP/TCP.

---

## 5. Vulnerability Reporting & Responsible Disclosure

If you discover a security vulnerability in Pulse, please report it privately:
- **Email**: `security@pulse-chat.local` (or file a private GitHub advisory)
- Please include steps to reproduce, impact assessment, and proof-of-concept payloads.
- We will acknowledge receipt within 48 hours and work with you to patch the issue before public disclosure.
