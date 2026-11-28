# In-App Notification Center Architecture

## 1. Scope & Storage

Wordpace provides an in-app notification center for real-time multiplayer alerts:
- Race invitations received, accepted, and declined.
- Matchmaking offers found, cancelled, and expired.
- System maintenance alerts.

## 2. Retention Policy

- Bounded to 50 notifications per user in memory.
- Synchronized across all open tabs of an authenticated user via Socket.IO `user:{userId}` rooms.
- Independent read tracking (`read: boolean`) and dismissal support.
