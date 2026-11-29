# Security Policy & Hardening — TYPO

This document details the security architecture, threat model, and defense-in-depth mechanisms implemented in TYPO.

---

## 1. Authentication & Session Security

- **Argon2id Password Hashing:** User passwords are encrypted using `@node-rs/argon2` with high-memory and high-iteration cryptographic parameters. Passwords must be at least 15 characters long.
- **Cryptographic Session Tokens:** Opaque 256-bit random tokens generated via `crypto.randomBytes(32)` and stored in Neon PostgreSQL exclusively as SHA-256 hashes (`tokenHash`).
- **HttpOnly Cookies:** Session tokens are delivered strictly via HttpOnly, SameSite=Lax, Secure cookies. JavaScript execution in the browser cannot read or exfiltrate session tokens.
- **Rebrand Dual-Cookie Support:** The server recognizes both `typo_session` and legacy `wordpace_session` cookies. Modern `typo_session` takes precedence; valid legacy sessions are transparently forward-migrated on first request. Logging out immediately clears both cookies simultaneously.
- **Session Revocation & Rotation:** Logging out or deleting an account immediately revokes sessions in PostgreSQL and severs active Socket.IO connections in real-time.

---

## 2. API & Network Security

- **HTTP Security Headers:** Integrated `helmet` middleware configuring strict transport security, DNS prefetch control, frameguard (anti-clickjacking), and MIME sniffing prevention.
- **Origin Validation & CORS:** Strict CORS allowlist with explicit origin verification and credentials support. Wildcard origins (`*`) are prohibited.
- **CSRF Defense:** State-changing HTTP methods (`POST`, `PUT`, `PATCH`, `DELETE`) inspect `Origin` and `Referer` headers against verified allowlists. Untrusted origins are rejected with HTTP 403 `CSRF_REJECTED`.
- **Cache-Control Isolation:** Sensitive user endpoints (`/api/v1/auth`, `/api/v1/profile`, `/api/v1/writing`, `/api/v1/typing`, `/api/v1/analytics`, `/api/v1/garage`) enforce `Cache-Control: private, no-cache, no-store, must-revalidate` to prevent reverse-proxy or browser caching of personal data across accounts.
- **Rate Limiting:**
  - Authentication endpoints: 30 attempts per 15 minutes per IP.
  - General API endpoints: 60 requests per minute per IP.
  - Multiplayer inputs: Monotonic sequence rate limiting with burst bounds.

---

## 3. Data Protection & Competitive Integrity

- **Database-Enforced Authorization:** Every data query scopes access to `req.user.id`. Users can never read, modify, or delete sessions belonging to other accounts.
- **Anti-Cheat Bounds:** Typing metrics exceeding 350 WPM or non-positive durations are mathematically rejected. Only server-validated keystroke sequences qualify for ranked competitive updates.
- **Transaction Idempotency:** Cosmetic purchases, reward grants, and competitive rating adjustments execute in atomic PostgreSQL transactions with unique composite constraints, mathematically preventing double-spending, duplicate XP, or negative balances.

---

## 4. Structured Logging & Secret Redaction

- Production logs are emitted as single-line JSON via [`server/src/utils/logger.ts`](file:///c:/Users/MANIKANDAN%20V/OneDrive/Desktop/typo/server/src/utils/logger.ts).
- Passwords, authorization tokens, session cookies, database URLs, and private essay bodies are automatically sanitized and replaced with `[REDACTED]`.
