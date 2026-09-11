# Authentication & Security Architecture Specification

This document details the complete end-to-end authentication, session management, WebAuthn passkey protocol, and zero-trust security architecture implemented across **Private Pulse Platform**.

---

## 1. Authentication System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client (React + WebAuthn API)"]
        UserCredentials["Email + Password / Passkey"]
        DeviceFingerprint["Device Fingerprint & IP Headers"]
        LocalTokenStore["In-Memory Access Token + HttpOnly Cookies"]
    end

    subgraph AuthPipeline ["API Gateway & Auth Controllers"]
        RateLimiter["IP Rate Limiting & Account Lock Guard"]
        PasswordService["Argon2id + Lazy Bcrypt Migration Engine"]
        TokenService["JWT Rotation & Token Family Lineage Engine"]
        PasskeyEngine["SimpleWebAuthn FIDO2 / Passkey Verifier"]
    end

    subgraph Persistence ["Data & Security Layer"]
        MongoDB[("MongoDB User & Security Documents")]
        RedisFamily[("Redis Active Token Families & Blocklist")]
    end

    UserCredentials -->|"POST /api/auth/login"| RateLimiter
    RateLimiter --> PasswordService
    PasswordService -->|"Verify Hash"| MongoDB
    PasswordService -->|"Issue Tokens"| TokenService
    TokenService -->|"Store Token Family"| RedisFamily
    TokenService -->|"Access Token (15m) + HttpOnly Refresh (7d)"| LocalTokenStore
    UserCredentials -->|"FIDO2 Passkey Challenge"| PasskeyEngine
    PasskeyEngine -->|"Verify Challenge & Signature"| MongoDB
```

---

## 2. Core Authentication Workflows

### 2.1. User Registration & Password Security
1. **Input Sanitization & Schema Validation**: Validates display name, email structure, and strong password constraints (minimum 8 characters, upper/lower/numbers/symbols).
2. **HIBP Pwned Passwords Verification**: Checks SHA-1 prefix against the *Have I Been Pwned* range API to block known compromised passwords.
3. **Argon2id Password Hashing**: Hashes passwords using `argon2id` (RFC 9106 recommended parameters: 19MB memory cost, 2 iterations, 1 parallelism).
4. **Email Verification Dispatch**: Creates a cryptographically random 6-hour token and sends a formatted HTML verification email via Nodemailer on Port `587` STARTTLS.

### 2.2. Login & Transparent Password Migration (Bcrypt $\rightarrow$ Argon2id)
1. **Account Lockout Protection (`middleware/accountLock.js`)**: Tracks failed login attempts in Redis (`login:attempts:${email}`). After 5 consecutive failures, the account is temporarily locked for 15 minutes (`429 Too Many Requests`).
2. **Dual-Algorithm Password Verification (`password.service.js`)**:
   - If hash starts with `$argon2id$`: Verified with native Argon2id module.
   - If hash starts with `$2a$` / `$2b$` (legacy bcrypt): Verified with bcryptjs.
3. **Transparent Lazy Migration**: Upon successful verification of a legacy bcrypt hash, the service automatically re-hashes the plain password using Argon2id and updates the user's MongoDB record asynchronously.
4. **Two-Factor Authentication (2FA TOTP)**: If 2FA is enabled, returns `{ requires2FA: true, tempToken }`. The user must submit a 6-digit TOTP code via `/api/auth/verify-2fa-login` before tokens are issued.

### 2.3. Refresh Token Family Rotation & Reuse Detection
1. **Access Tokens**: Short-lived JWTs (15 minutes) signed with `JWT_ACCESS_SECRET`.
2. **Refresh Tokens**: Long-lived JWTs (7 days) signed with `JWT_REFRESH_SECRET` and stored in `HttpOnly`, `SameSite=None`, `Secure` cookies.
3. **Family Lineage Tracking in Redis**:
   - Every refresh operation issues a new token pair and invalidates the old refresh token.
   - **Reuse Anomaly Detection**: If an old or already-used refresh token is presented, the system flags token theft, revokes the **entire token family**, and terminates all sessions associated with that user.

### 2.4. FIDO2 / WebAuthn Biometric Passkeys
1. **Passkey Registration (`@simplewebauthn/server`)**:
   - Client calls `GET /api/auth/passkeys/register-options`.
   - Server creates a cryptographic challenge stored temporarily in Redis.
   - Browser prompts Touch ID / Face ID / Windows Hello / YubiKey.
   - Client returns signed attestation to `/api/auth/passkeys/register-verify` to register the public key in MongoDB.
2. **Passwordless Login**:
   - User enters email or selects passkey login.
   - Server returns an authentication challenge.
   - Client cryptographically signs the challenge with the device hardware key.
   - Server verifies signature (`/api/auth/passkeys/login-verify`) and issues session tokens without requiring passwords.

---

## 3. Session & Security Endpoint Reference

| Endpoint | Method | Security Mechanisms |
| :--- | :---: | :--- |
| `/api/auth/register` | `POST` | HIBP Check, Argon2id Hash, Rate Limited |
| `/api/auth/login` | `POST` | Brute-force Lockout (5 attempts/15m), Anomaly Detection |
| `/api/auth/refresh-token` | `POST` | Token Family Rotation, Instant Reuse Revocation |
| `/api/auth/logout` | `POST` | Token Family Deletion, Cookie Erasure |
| `/api/auth/signout-everywhere` | `POST` | Complete Redis User Session Family Purge |
| `/api/auth/2fa/setup` | `POST` | Speakeasy TOTP Key Generation, QR Code Generation |
| `/api/auth/2fa/verify` | `POST` | 6-digit TOTP Verification, Emergency Backup Codes (8 digits) |
| `/api/auth/passkeys/register-options`| `GET` | WebAuthn FIDO2 Challenge Generation |
| `/api/auth/passkeys/login-verify` | `POST` | WebAuthn Cryptographic Signature Verification |
