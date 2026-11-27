# Session Security & Defense-in-Depth Guide

## 1. Threat Mitigation Matrix

| Vulnerability Vector | Threat Impact | Wordpace Defense Strategy |
| :--- | :--- | :--- |
| **XSS Token Exfiltration** | Malicious script steals tokens from `localStorage` | **HttpOnly Cookies:** Session tokens are physically inaccessible to client-side JS. |
| **CSRF Attacks** | Unauthorized cross-site form submissions | **`SameSite=Lax` + Custom Headers:** State-changing requests enforce `X-Requested-With: XMLHttpRequest` and SameSite origin isolation. |
| **Database Credential Leak** | Plaintext or reversible session theft | **SHA-256 Hash Storage:** Only cryptographic digests of tokens are stored in the database. |
| **Account Enumeration** | Attackers probe for registered email addresses | **Generic Error Messages:** "Invalid credentials" returned identically for wrong password or missing user. |
| **Session Fixation** | Attacker forces a pre-set session ID | **Session Rotation:** New token generated immediately on registration and login. |
| **Credential Stuffing** | Automated brute-force attacks | **Argon2id + Rate Limiting:** High computational cost + Express rate limiting (60 requests/minute). |

---

## 2. Multi-Session Invalidation
- Users can view all active sessions via the Settings panel.
- Password change automatically revokes all other sessions, safeguarding compromised sessions immediately.
- Account deletion cascades and deletes all active sessions instantly.
