# Google Authentication Setup Guide — TYPO

This document provides complete instructions for configuring Google OAuth 2.0 / OpenID Connect authentication in TYPO.

---

## 1. Google Cloud Console Configuration

To enable **Continue with Google**, **Sign Up with Google**, and account linking in TYPO:

1. Navigate to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a Google Cloud Project (e.g. `typo-production`).
3. Open **APIs & Services** → **OAuth consent screen**:
   - User Type: **External**
   - App Name: `TYPO`
   - User Support Email: `support@typo.app` (or your administrator email)
   - Developer Contact Email: your email
   - Scopes: `openid`, `profile`, `email`
4. Open **APIs & Services** → **Credentials**:
   - Click **Create Credentials** → **OAuth client ID**.
   - Application Type: **Web application**.
   - Name: `TYPO Web Client`.
   - **Authorized JavaScript origins**:
     - Development: `http://localhost:5173`, `http://localhost:5174`
     - Production: `https://typo.app` (or your production origin)
   - **Authorized redirect URIs**:
     - Development: `http://localhost:5173/auth/google/callback`, `http://localhost:5174/auth/google/callback`
     - Production: `https://typo.app/auth/google/callback`
5. Note down your **Client ID** and **Client Secret**.

---

## 2. Server Environment Configuration

Add the following environment variables to `server/.env` (and your production secret store):

```env
# Google OAuth 2.0 Configuration
GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-your-client-secret"
GOOGLE_REDIRECT_URI="http://localhost:5173/auth/google/callback"
```

In production, update `GOOGLE_REDIRECT_URI` to match your production domain:
```env
GOOGLE_REDIRECT_URI="https://typo.app/auth/google/callback"
```

---

## 3. Architecture & Security Invariants

### 3.1 Backend Token Verification
- All ID tokens and authorization codes are verified on the backend using official `google-auth-library` (`GoogleAuthService`).
- Checks include signature verification, issuer validation (`accounts.google.com`), audience validation (`GOOGLE_CLIENT_ID`), expiration time, and `email_verified: true`.

### 3.2 Session Issuance
- Upon successful verification, TYPO issues standard opaque cryptographic session tokens (`typo_session`) stored in an `HttpOnly`, `SameSite=Lax`, `Secure` cookie.
- Google access or ID tokens are never exposed to client-side localStorage.

### 3.3 Safe Account Linking
- **No Blind Auto-Linking:** If an account already exists with the same email under password authentication, Google sign-in returns HTTP 409 prompting the user to log in with their password first before linking.
- **Lockout Prevention:** Unlinking a Google provider is strictly forbidden if the user does not have a password or an alternate authentication provider configured.
- **Unique Passwords Optional:** Users registering via Google have `passwordHash: null` and can create a password at any time via Account Settings (`/settings`).
