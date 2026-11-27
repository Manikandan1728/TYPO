# Socket.IO Event Protocol Specification (v1.0.0)

## 1. Protocol Overview

- **Protocol Version:** `1.0.0`
- **Transport Modes:** `websocket` (primary), `polling` (fallback)
- **Max Payload Size:** 64 KB
- **Handshake Authentication:** HttpOnly session cookie (`wordpace_session`)

---

## 2. Client-to-Server Events

### `connection:ping`
Used for telemetry, round-trip packet measurement, and server clock offset estimation.
- **Payload Schema:**
  ```typescript
  {
    clientTime: number // Unix epoch ms
    protocolVersion?: string // Defaults to "1.0.0"
  }
  ```
- **Acknowledgement Callback:**
  ```typescript
  (response: ConnectionPongPayload | SocketErrorPayload) => void
  ```
- **Rate Limit:** Maximum 60 calls per 60 seconds per socket.

### `connection:sync`
Requests instant high-precision time synchronization snapshot.
- **Payload Schema:**
  ```typescript
  {
    clientTime: number
  }
  ```
- **Response Event / Ack:** `ConnectionPongPayload`

---

## 3. Server-to-Client Events

### `connection:ready`
Sent immediately upon successful handshake completion.
- **Payload Schema:**
  ```typescript
  {
    socketId: string
    userId: string
    username: string
    displayName: string
    serverTime: number
    protocolVersion: string
  }
  ```

### `connection:pong`
Response to client ping.
- **Payload Schema:**
  ```typescript
  {
    clientTime: number
    serverTime: number
    receivedAt: number
  }
  ```

### `connection:revoked`
Sent immediately prior to terminating the socket connection due to session invalidation.
- **Payload Schema:**
  ```typescript
  {
    reason: 'LOGOUT' | 'SESSION_REVOKED' | 'ALL_SESSIONS_REVOKED' | 'ACCOUNT_DELETED'
    message: string
    timestamp: number
  }
  ```

### `connection:error`
Emitted when an operational or validation failure occurs.
- **Payload Schema:**
  ```typescript
  {
    code: SocketErrorCode
    message: string
    timestamp: number
    details?: Record<string, unknown>
  }
  ```

---

## 4. Error Codes

| Error Code | Description | Client Action |
|---|---|---|
| `UNAUTHENTICATED` | Session cookie missing, invalid, or malformed. | Prompt user to sign in (`/login`). |
| `SESSION_EXPIRED` | Session validity duration exceeded. | Redirect to sign in. |
| `SESSION_REVOKED` | Session explicitly terminated by user or security policy. | Notify user; clean up local connection state. |
| `ACCOUNT_DEACTIVATED` | User account deactivated or marked deleted. | Disconnect and prevent reconnect. |
| `INVALID_ORIGIN` | Handshake origin header rejected by security policy. | Check CORS and proxy headers. |
| `INVALID_PAYLOAD` | Zod validation failed for incoming payload. | Fix payload schema. |
| `RATE_LIMITED` | Event frequency exceeded safe threshold. | Back off requests. |
| `PROTOCOL_MISMATCH` | Incompatible major protocol version. | Refresh application client. |
| `DB_UNAVAILABLE` | Database unreachable during handshake verification. | Display server unavailable banner; retry with backoff. |
| `INTERNAL_ERROR` | Unhandled server exception during request processing. | Log error and retry. |
