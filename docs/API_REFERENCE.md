# REST API Reference (Phase 5)

## Base URL
`/api/v1`

---

## 1. Authentication (`/auth`)

### `POST /auth/register`
**Body:**
```json
{
  "email": "user@example.com",
  "username": "driver_one",
  "displayName": "Driver One",
  "password": "A-long-secure-passphrase-2026"
}
```
**Response (201):**
```json
{
  "user": { "id": "uuid", "email": "user@example.com", "createdAt": "ISO" },
  "profile": { "username": "driver_one", "displayName": "Driver One", "avatar": "avatar-cyber-lime" },
  "preferences": { ... }
}
```

### `POST /auth/login`
**Body:**
```json
{
  "login": "driver_one",
  "password": "A-long-secure-passphrase-2026"
}
```

---

## 2. Profiles & Preferences (`/profile`)

### `GET /profile/me`
Returns current user profile and preferences.

### `PATCH /profile/me`
**Body:**
```json
{
  "displayName": "New Name",
  "bio": "Racing enthusiast",
  "avatar": "avatar-obsidian-cyan",
  "visibility": "PUBLIC"
}
```

### `GET /profile/search?q=:query`
Search players by username or display name (respects user blocks).

---

## 3. Writing Persistence (`/writing`)

### `POST /writing/sessions`
Save completed essay draft and metrics.
### `GET /writing/sessions?limit=20&offset=0`
List user essays paginated with evaluation scores.
### `GET /writing/sessions/:id`
Fetch specific essay by ID.
### `DELETE /writing/sessions/:id`
Delete specific essay.

---

## 4. Typing Persistence (`/typing`)

### `POST /typing/sessions`
Save typing session result, race position, and update personal bests.
### `GET /typing/sessions?limit=20&offset=0&mode=race`
List typing runs with filter options.
### `GET /typing/records`
Fetch lifetime personal records by mode.

---

## 5. Guest Data Migration (`/migration`)

### `POST /migration/import`
**Body:**
```json
{
  "clientImportId": "unique-client-uuid",
  "writingSessions": [...],
  "typingSessions": [...],
  "preferences": { ... }
}
```
**Response (201 or 200):**
```json
{
  "success": true,
  "idempotentSkip": false,
  "importedWritingCount": 3,
  "importedTypingCount": 12
}
```

---

## 6. Social Community (`/social`)

- `POST /social/requests` — Send friend request `{ "targetUserId": "uuid" }`
- `POST /social/requests/:id/respond` — Accept/Decline request `{ "action": "accept" }`
- `DELETE /social/requests/:id` — Cancel outgoing request
- `GET /social/requests/incoming` — List incoming pending requests
- `GET /social/requests/outgoing` — List sent pending requests
- `GET /social/friends` — List confirmed friends
- `DELETE /social/friends/:userId` — Remove friend
- `POST /social/block` — Block user
- `DELETE /social/block/:userId` — Unblock user
- `GET /social/blocked` — List blocked players
