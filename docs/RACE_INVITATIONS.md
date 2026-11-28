# Direct Race Invitations & Lifecycle

## 1. Invitation Lifecycle

```
    [Create Invitation]
             |
             v
         (pending) ───[Expires after 60s]───> (expired)
             |
             +───[Sender Cancels]─────────────> (cancelled)
             |
             +───[Room Closes / Starts]───────> (invalidated)
             |
             +───[Recipient Declines]─────────> (declined)
             |
             v
         (accepted) ───> [Atomic RoomManager.joinRoom]
```

## 2. Constraints & Rate Limits

- Maximum 5 active outgoing pending invitations per sender.
- Duplicate pending invitations to the same recipient for the same room are rejected.
- Atomic validation ensures an accepted invitation cannot exceed the room's maximum driver capacity (`maxPlayers`).
