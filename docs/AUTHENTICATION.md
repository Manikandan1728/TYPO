# Authentication Architecture & Session Security

## 1. Overview
Wordpace implements an enterprise-grade, stateful session authentication architecture designed to eliminate token exposure in browser memory and mitigate credential stuffing.

---

## 2. Core Security Pillars

### A. Argon2id Password Hashing
- Algorithm: **Argon2id** via `@node-rs/argon2`.
- Parameters:
  - Memory Cost: $19\text{ MiB}$ ($19,456\text{ KB}$)
  - Time Cost: 2 iterations
  - Output Length: 32 bytes
  - Parallelism: 1 thread
- Password Policy:
  - Minimum length: **15 characters** for high entropy without arbitrary composition rules.
  - Maximum length: **128 characters** allowing long passphrases and password managers.
  - No silent truncation or plaintext logging.

### B. Cryptographic Opaque Session Tokens
- Client receives a 256-bit cryptographically random token (`crypto.randomBytes(32).toString('hex')`).
- Database stores only the **SHA-256 hash** of the token. A database compromise cannot leak active session credentials.
- Automatic session rotation upon login, registration, and password changes.

### C. HttpOnly Cookie Delivery
- Cookie Name: `wordpace_session`
- Flags:
  - `HttpOnly`: Strictly prevents JavaScript `document.cookie` XSS exfiltration.
  - `SameSite: 'lax'`: Provides CSRF protection for standard top-level navigation.
  - `Path: '/'`: Scoped to entire domain.
  - `Secure`: Enforced in production (`COOKIE_SECURE=true` or `NODE_ENV=production`).
  - `MaxAge`: 14 days ($1,209,600\text{ s}$).

---

## 3. Authentication Endpoints

| Endpoint | Method | Auth Required | Description |
| :--- | :--- | :--- | :--- |
| `/api/v1/auth/register` | `POST` | No | Creates user, profile, session & sets cookie |
| `/api/v1/auth/login` | `POST` | No | Validates credentials, sets session cookie |
| `/api/v1/auth/logout` | `POST` | Optional | Revokes session & clears cookie |
| `/api/v1/auth/me` | `GET` | Yes | Retrieves authenticated user profile & preferences |
| `/api/v1/auth/change-password`| `POST` | Yes | Updates password & revokes other sessions |
| `/api/v1/auth/forgot-password`| `POST` | No | Dispatches reset token via `EmailProvider` |
| `/api/v1/auth/reset-password` | `POST` | No | Consumes single-use token, resets password |
| `/api/v1/auth/sessions` | `GET` | Yes | Lists active user sessions |
| `/api/v1/auth/sessions/:id` | `DELETE`| Yes | Revokes specific session |
| `/api/v1/auth/account` | `DELETE`| Yes | Permanently erases account and records |
