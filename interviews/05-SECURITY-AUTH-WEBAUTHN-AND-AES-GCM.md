# Module 05 — Zero-Trust Security, Auth, WebAuthn & Encryption

> **Covered Question Sections**: 8 (Auth Core & Token Lineage), 9 (WebAuthn / Passkeys), 10 (TOTP 2FA), 11 (HIBP Compromised Passwords), 12 (CSRF, CORS & XSS), 13 (AES-256-GCM Authenticated Encryption)

---

## 🔒 Section 8: Authentication & Refresh Token Lineage

### Q8.1: Explain Password Hashing: Why Argon2id over bcrypt?
Pulse utilizes **Argon2id** (winner of Password Hashing Competition).

#### Comparison Matrix

| Algorithm | Type | GPU/ASIC Resistance | Memory Hardness | Recommended Parameters |
| :--- | :--- | :---: | :---: | :--- |
| **MD5 / SHA256** | General Hash | ❌ Zero | ❌ None | **DO NOT USE FOR PASSWORDS** |
| **bcrypt** | CPU-hard | ❌ Moderate | ❌ Limited (4KB) | Cost factor 12 |
| **Argon2id** | Hybrid (Time + Memory) | ✅ Extreme | ✅ High (64MB) | `m=65536, t=3, p=4` |

#### Why Argon2id?
1. **Memory Hardness (`m=65536` - 64MB)**: Dedicated GPU/ASIC cracking rigs rely on high parallel compute with tiny memory footprint per core. Argon2id forces each hash attempt to allocate 64MB RAM, rendering GPU parallel cracking cost-prohibitive!
2. **Side-Channel Resistance**: Argon2id combines Argon2i (resistant to side-channel timing attacks) and Argon2d (resistant to GPU cracking).

#### Transparent Password Hash Migration (bcrypt -> Argon2id):
When legacy users log in:
1. Verify submitted password against stored bcrypt hash (`bcrypt.compare`).
2. If valid, re-hash password using Argon2id (`argon2.hash`).
3. Replace stored hash in MongoDB transparently.

---

### Q8.2: Explain Refresh Token Family Lineage & Compromise Reuse Detection.

#### The Token Theft Scenario:
Stateless short-lived access tokens (15m) paired with long-lived refresh tokens (7d) are standard. However, if an attacker steals a user's refresh token from `localStorage`, they can mint new access tokens indefinitely unless revoked.

#### Pulse Solution: Refresh Token Rotation with Family Lineage:
1. Every authentication session generates a unique `familyId` (UUID).
2. Refresh tokens form a parent-child chain stored in Redis:
   `session:${familyId} -> { currentTokenHash, parentTokenHash, isRevoked }`
3. **Normal Refresh Flow**:
   Client sends `RefreshToken_V1` -> Server validates -> Server issues `AccessToken_V2` + `RefreshToken_V2` -> Invalidates `RefreshToken_V1` in Redis.
4. **Breach Detection Trigger (Reuse of Stolen Token)**:
   If an attacker sends `RefreshToken_V1` *after* the legitimate client already rotated to `RefreshToken_V2`:
   - Server detects `RefreshToken_V1` was already consumed!
   - **Emergency Mitigation**: Server immediately flags `familyId` as **COMPROMISED** and revokes the **entire token family** in Redis!
   - Both the attacker and legitimate user are logged out instantly across all devices!

```
Legitimate Client                 Server / Redis                    Attacker
       │                                │                              │
       ├── 1. Refresh w/ Token_V1 ─────►│                              │
       │◄── 2. Returns Token_V2 ────────┤                              │
       │                                │                              │
       │                                │◄── 3. Tries Reusing Token_V1 ─┤
       │                                │                              │
       │                                │── 4. DETECTS REUSE BREACH!  │
       │                                │   Revokes ALL tokens in      │
       │                                │   familyId lineage!          │
```

---

## 🔑 Section 9: WebAuthn / Passkeys (FIDO2)

### Q9.1: What is WebAuthn and how does Passkey Registration & Authentication work?
**Answer**:
WebAuthn (FIDO2 standard) replaces passwords with **Asymmetric Public-Key Cryptography** bound to device authenticators (Apple TouchID/FaceID, Windows Hello, YubiKey).

#### 1. Passkey Registration Flow:
```
Client (Browser)                         Express Gateway                    Authenticator (TPM/Secure Enclave)
   │                                            │                                      │
   │─── 1. POST /auth/passkey/register-options ►│                                      │
   │◄── 2. Challenge + RP ID (pulse.app) ───────│                                      │
   │                                                                                   │
   │─── 3. navigator.credentials.create({ challenge }) ───────────────────────────────►│
   │                                                                                   │ (Prompt Biometric)
   │                                                                                   │ Generates Key Pair
   │◄── 4. Credential ID + Public Key + Attestation Signature ─────────────────────────│
   │                                            │
   │─── 5. POST /auth/passkey/register-verify ──►│ (Verifies Signature & Saves
   └────────────────────────────────────────────┘  PublicKey in Mongo User Schema)
```

#### 2. Passkey Authentication Flow:
1. Client requests authentication options: `POST /auth/passkey/login-options`.
2. Server generates cryptographically random 32-byte challenge string and saves in Redis (`challenge:${sessionId}`, 60s TTL).
3. Client prompts user biometric: `navigator.credentials.get({ challenge })`.
4. Authenticator signs challenge using device **Private Key** (which never leaves hardware).
5. Client sends signature back to server.
6. Server verifies signature using user's stored **Public Key** (`crypto.verify`). If valid, logs user in!

#### Why WebAuthn is 100% Phishing Resistant:
Browser enforces that **Relying Party ID (RP ID)** and `origin` match `window.location.origin`. If user visits fake site `evil-pulse.app`, browser refuses to invoke passkey signature for `pulse.app`!

---

## 📱 Section 10: TOTP / 2FA & Section 11: HIBP Compromised Passwords

### Q10.1: How does TOTP (Time-based One-Time Password) work?
- **Shared Secret**: Server generates 160-bit Base32 secret key shared with authenticator app (Google Authenticator) via QR Code (`otpauth://totp/Pulse:user@email.com?secret=JBSWY3DPEHPK3PXP`).
- **HMAC Time Calculation**:
  Both client and server calculate 30-second time steps: $T = \lfloor \frac{\text{CurrentTimestamp} - 0}{30} \rfloor$.
- Code generated using HMAC-SHA1: $\text{HMAC-SHA1}(\text{Secret}, T)$. Truncated to 6-digit integer.
- **Clock Drift Tolerance**: Server validates $T-1, T, T+1$ windows to allow $\pm 30$ second client clock drift.

---

### Q11.1: Explain Compromised Password Checking using HIBP K-Anonymity.
To prevent users from selecting leaked passwords without exposing cleartext passwords to third parties:

1. Client or server hashes candidate password with SHA-1:
   `"Password123!"` -> `CBFD28208FC06F241400870FA6E12065150ADA6A`
2. **K-Anonymity Prefixing**: Take ONLY the **first 5 characters**: `CBFD2`.
3. Query Have I Been Pwned API: `GET https://api.pwnedpasswords.com/range/CBFD2`.
4. HIBP returns thousands of matching hash suffixes that start with `CBFD2`.
5. Server locally checks if remaining suffix `8208FC06F241400870FA6E12065150ADA6A` exists in list.
6. **Privacy Guarantee**: HIBP never receives complete password hash; user password integrity is preserved!

---

## 🔐 Section 13: AES-256-GCM Authenticated Encryption

### Q13.1: Why AES-256-GCM for Integration Credentials, and how does it work?

#### Why Authenticated Encryption?
Unauthenticated modes like AES-CBC encrypt plaintext, but an attacker with database access can tamper with ciphertext bits (Bit-Flipping Attack). AES-GCM (Galois/Counter Mode) provides **Encryption AND Authenticity Verification**.

```
Plaintext Credential ("ghp_abc123secret") ──┐
256-bit Encryption Key                      ├──► [AES-256-GCM Engine] ──► Ciphertext
Unique 96-bit Initialization Vector (IV)   ──┘                              │
                                                                             ▼
                                                                    128-bit Auth Tag
```

#### Pulse Encrypted Record Structure:
Stored in MongoDB as:
```json
{
  "encryptedData": "a7f3b89e...",
  "iv": "3f8b1c2d0e4a...",
  "authTag": "9e8d7c6b5a4f..."
}
```

```javascript
// server/src/utils/crypto.util.js
const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits recommended for GCM

const encrypt = (text, masterKeyHex) => {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, Buffer.from(masterKeyHex, 'hex'), iv);
  
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');

  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'),
    authTag
  };
};

const decrypt = (encryptedRecord, masterKeyHex) => {
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    Buffer.from(masterKeyHex, 'hex'),
    Buffer.from(encryptedRecord.iv, 'hex')
  );
  
  decipher.setAuthTag(Buffer.from(encryptedRecord.authTag, 'hex'));
  let decrypted = decipher.update(encryptedRecord.encryptedData, 'hex', 'utf8');
  decrypted += decipher.final('utf8'); // Throws Error if Auth Tag mismatch (tampered!)
  return decrypted;
};
```

#### Critical Encryption Rules:
1. **IV Uniqueness**: MUST generate a fresh `crypto.randomBytes(12)` IV for *every single encryption*. Reusing IVs under AES-GCM breaks confidentiality and allows key extraction!
2. **Master Key Storage**: Master encryption key is injected via secure Environment Variable (`ENCRYPTION_KEY_HEX`) or AWS KMS / HashiCorp Vault. NEVER stored in MongoDB!
