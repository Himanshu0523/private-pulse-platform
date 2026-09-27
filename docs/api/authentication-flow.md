# 🔐 Authentication & Authorization Architecture Specification (Phase 3)

This document specifies the security protocols, session lifecycles, Role-Based Access Control (RBAC) hierarchy, and multi-tenant isolation guarantees implemented across **Pulse Platform**.

---

## 🏗️ Authentication Pipeline Overview

```mermaid
flowchart TD
    subgraph Client ["Client (React SPA)"]
        Credentials["User Credentials / Passkey"]
        SessionStore["In-Memory Access Token + HttpOnly Refresh Cookie"]
    end

    subgraph AuthLayer ["Authentication Layer"]
        RateLimit["Rate Limiter & Account Lock"]
        HashVerifier["Argon2id + Bcrypt Migration"]
        TwoFactor["TOTP 2FA Verification"]
        TokenRotator["JWT Rotation & Family Lineage"]
    end

    subgraph RBACLayer ["Authorization & Tenant Isolation"]
        TenantExtractor["Workspace Context Extractor (Header/Param)"]
        MemberResolver["Workspace Member & Role Resolver"]
        PermissionChecker["RBAC & Granular Permission Validator"]
    end

    Credentials --> RateLimit --> HashVerifier --> TwoFactor --> TokenRotator
    TokenRotator --> SessionStore
    SessionStore -->|"Authenticated API Request"| TenantExtractor
    TenantExtractor --> MemberResolver --> PermissionChecker -->|"Authorized"| TargetResource[("Target Resource")]
```

---

## 📝 Step 3.1 — Registration Flow & Security Architecture

```mermaid
sequenceDiagram
    autonumber
    actor User as Client (Web / Mobile)
    participant Auth as auth.controller.js
    participant Breach as breachCheck.service.js
    participant Model as User.js (Mongoose)
    participant Pwd as password.service.js
    participant Email as email.service.js
    participant DB as MongoDB Atlas

    User->>Auth: POST /api/auth/register { email, password, displayName }
    Note over Auth: Input sanitization & Hash-DoS check (max 128 chars)
    Auth->>Breach: isPasswordBreached(password) [HIBP k-Anonymity]
    Breach-->>Auth: Verified safe
    Auth->>DB: User.findOne({ email })
    alt Email already registered
        DB-->>Auth: Existing account found
        Auth-->>User: 409 Conflict (Client redirects to /login)
    else Email available
        Auth->>Model: User.create({ email, password, isEmailVerified: false, ... })
        Model->>Pwd: pre('save') hook -> hashPassword()
        Note over Pwd: Argon2id (primary) or bcryptjs (rounds: 10 fallback)
        Pwd-->>Model: Secure hash + salt
        Model->>DB: Save user document
        DB-->>Auth: User record created

        par Non-Blocking Email Dispatch
            Auth->)Email: sendVerificationEmail({ to, verificationUrl })
            Note over Email: Dispatched in background via SMTP Pool (Port 465 SSL)
        and Verification Gate
            Note over Auth: REQUIRE_EMAIL_VERIFICATION = true
            Auth-->>User: 201 Created (requiresEmailVerification: true, NO tokens issued)
        end
    end
```

### Detailed Registration Steps:
1. **Input Sanitization & Hash-DoS Protection**:
   - `email`: Normalized, trimmed, and converted to lowercase.
   - `password`: Enforces a minimum of 6 characters and a maximum of 128 characters **prior to hashing** to prevent CPU exhaustion Denial-of-Service attacks.
2. **Breach Check via $k$-Anonymity**:
   - Checks against the HaveIBeenPwned database using the first 5 characters of the SHA-1 hash (`ENABLE_PWNED_CHECK=true`). The plaintext password never leaves the server.
3. **Duplicate Prevention**:
   - Verifies email uniqueness in MongoDB. Returns `409 Conflict` so the frontend gracefully informs the user and routes them to sign in.
4. **Adaptive Password Hashing**:
   - Primary: **Argon2id** (memory: ~19MB, timeCost: 2).
   - Fallback: **bcryptjs** (rounds: 10, ~100ms) with automatic transparent migration to Argon2id when legacy users log in.
5. **Mandatory Verification Gate (Security Fix)**:
   - For unverified accounts, the server **does not issue access or refresh tokens** upon registration. Users cannot access authenticated resources until their email ownership is confirmed.
6. **Non-Blocking Background Email Delivery**:
   - Dispatches a 6-hour crypto-random verification token (`crypto.randomBytes(32).toString('hex')`) via Gmail SSL/465 pooled connections.
   - Email dispatch is completely asynchronous (`.then().catch()`), preventing SMTP latency or timeouts from hanging user onboarding.

---

## 🔑 Step 3.2 — Login Protocol & Multi-Factor Authentication

```mermaid
sequenceDiagram
    autonumber
    actor User as Client
    participant Auth as auth.controller.js
    participant Lock as accountLock.js
    participant Model as User.js
    participant Anomaly as anomalyDetection.service.js
    participant TokenFam as tokenFamily.service.js

    User->>Auth: POST /api/auth/login { email, password }
    Auth->>Lock: isAccountLocked(email)
    alt Account locked
        Lock-->>Auth: Locked (failed attempts >= 5)
        Auth-->>User: 429 Too Many Requests (Retry-After: 15m)
    else Account active
        Auth->>Model: User.findOne({ email }).select('+password')
        Auth->>Model: user.comparePassword(password)
        alt Password mismatch
            Auth->>Lock: incrementFailedAttempts(email)
            Auth-->>User: 401 Unauthorized (Remaining attempts shown)
        else Password valid
            Auth->>Lock: resetLoginAttempts(email)
            alt Email not verified
                Auth-->>User: 403 Forbidden (EMAIL_NOT_VERIFIED)
            else 2FA Enabled
                Auth-->>User: 200 OK { requires2FA: true, tempToken (5m) }
            else Standard Login
                Auth->>Anomaly: inspectLoginDevice(user, req)
                Auth->>TokenFam: createTokenFamily(userId, fingerprint)
                TokenFam-->>Auth: { familyId, tokenId }
                Auth-->>User: 200 OK + JWT Access Token + httpOnly Refresh Cookie
            end
        end
    end
```

### Detailed Login Protections:
1. **Brute Force & Lockout Defense**:
   - Redis tracks consecutive failed login attempts (`login:attempts:${email}`).
   - After 5 consecutive failed attempts, the account is locked for 15 minutes (`429 Too Many Requests`), and a security alert email is dispatched.
2. **Email Verification Enforcement**:
   - If `isEmailVerified === false` and `REQUIRE_EMAIL_VERIFICATION !== 'false'`, the server returns `403 EMAIL_NOT_VERIFIED` with a direct call-to-action to resend or verify.
3. **Multi-Factor Authentication (2FA)**:
   - When enabled, returns a short-lived `tempToken` (5-minute expiration, type: `2fa_pending`).
   - Verified via `POST /api/auth/2fa/verify-login` using either a 6-digit TOTP code or an 8-digit emergency backup code.
4. **Token Family Generation**:
   - Creates a unique family lineage (`fam_<id>`) and initial refresh token (`tok_<id>`) in Redis with the client device fingerprint.

---

## ⏳ Step 3.3 — Token Rotation & Grace Window Architecture

Pulse implements an **OAuth 2.0 / RFC 6819 Token Family Rotation** model with an enterprise concurrency grace window to defend against replay attacks while supporting modern asynchronous frontends:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        SESSION LIFECYCLE                               │
├──────────────────────┬─────────────────────────────────────────────────┤
│ Access Token         │ 15 minutes TTL, short-lived, sent in auth header│
│ Refresh Token        │ 30 days family TTL, HttpOnly Secure Cookie      │
│ Cookie Configuration │ SameSite='none' (Prod HTTPS) / 'lax' (Dev)      │
│ Token Family Key     │ Redis: `refresh:{familyId}`                     │
│ Grace Window         │ 30 seconds for concurrent requests (Same Device)│
│ Replay Defense       │ Immediate revocation of ALL sessions for user   │
│ Sign Out Everywhere  │ Purges all Redis session sets for user ID       │
└──────────────────────┴─────────────────────────────────────────────────┘
```

### How the 30-Second Concurrency Grace Window Works:
When an access token expires, client applications frequently trigger multiple parallel requests (e.g. chat messages, profile fetch, notification count). Without a grace window, two concurrent refresh calls would cause the second call to trigger false "token reuse" and nuke the user's active session.

* **Normal Rotation**:
  1. Client sends current refresh token `tokenId`.
  2. Server verifies `family.currentTokenId === tokenId`.
  3. Server rotates token: sets `previousTokenId = oldTokenId`, `currentTokenId = newTokenId`, and `rotatedAt = Date.now()`.
  4. Returns the new access and refresh tokens.
* **Concurrent Request During Rotation**:
  1. A second request from the **same device** arrives with the recently-rotated `previousTokenId`.
  2. Server verifies:
     - `family.previousTokenId === tokenId`
     - Device fingerprint matches the original session (`isSameDevice === true`)
     - `Date.now() - family.rotatedAt < 30,000` (within 30 seconds)
  3. The server safely returns the already-rotated current token **without re-rotating or revoking sessions**.
* **Token Theft / Replay Attack**:
  1. An attacker intercepts `previousTokenId` and presents it from a different device fingerprint (`attacker_device`) OR outside the 30s grace window.
  2. The server detects token reuse:
     - Deletes the compromised family from Redis (`refresh:{familyId}`).
     - Calls `signOutEverywhere(userId)` to invalidate all active sessions across all devices.
     - Logs a high-priority security incident in `ComplianceLog`.

---

## 🛡️ Step 3.5 — Role-Based Access Control (RBAC)

Authorization resolves hierarchically: **User $\rightarrow$ Workspace Membership $\rightarrow$ Role $\rightarrow$ Permissions**.

### 👑 Role Hierarchy Table

| Role | Hierarchy Level | Key Responsibilities |
| :--- | :---: | :--- |
| **`owner`** | Level 5 | Workspace creator, billing, ownership transfer, all permissions (`*`) |
| **`admin`** | Level 4 | Manages members, roles, channels, integrations, knowledge bases |
| **`moderator`** | Level 3 | Manages rooms, moderates messages, deletes flagged content, manages calls |
| **`member`** | Level 2 | Reads/sends messages, creates rooms, uploads files, initiates calls |
| **`guest`** | Level 1 | Read-only or single-channel restricted access |

### 📋 Granular Permission Matrix

```javascript
const DEFAULT_ROLE_PERMISSIONS = {
  owner: ['*'],
  admin: [
    'workspace.read', 'workspace.update',
    'member.invite', 'member.remove', 'member.role.update',
    'room.create', 'room.update', 'room.delete',
    'message.create', 'message.update', 'message.delete',
    'file.upload', 'file.delete',
    'call.start', 'call.manage',
    'integration.manage', 'knowledge.manage'
  ],
  moderator: [
    'workspace.read',
    'member.invite',
    'room.create', 'room.update',
    'message.create', 'message.update', 'message.delete',
    'file.upload', 'file.delete',
    'call.start', 'call.manage',
    'knowledge.manage'
  ],
  member: [
    'workspace.read',
    'member.invite',
    'room.create',
    'message.create', 'message.update',
    'file.upload',
    'call.start'
  ],
  guest: [
    'workspace.read',
    'message.create',
    'file.upload'
  ]
};
```

---

## 🏢 Step 3.6 — Strict Tenant Isolation & Resource Pipeline

Tenant isolation guarantees that data from one workspace can never leak into another.

### 🛡️ Resource Execution Pipeline
```
Authenticated Request → Resource Action
   ↓
Resolve req.user, req.membership, req.workspace
   ↓
requirePermission('resource.action')
   ↓
Fetch target resource by ID
   ↓
Assert resource.workspaceId === req.workspace._id
   ↓
If action is destructive/high-risk → require step-up re-auth
   ↓
Execute Controller Action
```

### Isolation Rules:
1. **Explicit Scoping**: All workspace-level database queries must explicitly include `workspaceId`.
2. **Never Trust Client Workspace Claims**: Client-provided workspace parameters (`req.headers['x-workspace-id']`, `req.params.workspaceId`) are never trusted directly.
3. **Mandatory Resolution Pipeline**:
```
Authenticated User (JWT)
       ↓
Lookup WorkspaceMember { workspace: workspaceId, user: req.user._id }
       ↓
Set req.membership & req.workspace
       ↓
Evaluate requirePermission('resource.action')
       ↓
Fetch target resource & assert resource.workspaceId === req.workspace._id
       ↓
Execute Controller Query scoped to req.workspace._id
```
