# Real-Time Social Presence System & Privacy

## 1. Presence States

Wordpace derives user presence directly from authoritative application state:

- `available`: Authenticated, connected, and active in the paddock or menus.
- `in_lobby`: Occupying a private or matchmade Grand Prix lobby.
- `racing`: Actively racing on track in an authoritative multiplayer race.
- `writing`: In the Intelligent Writing Studio (displayed only if permitted by privacy settings; never reveals essay topic or content).
- `away`: Connected but idle for longer than 5 minutes.
- `offline`: No active authenticated socket connections.

## 2. Privacy Settings

Users can configure their presence privacy via settings:
- `shareOnlineStatus`: When false, the user always appears as `offline` to friends.
- `allowRaceInvitations`: When false, friends cannot send direct race invites.
- `shareCurrentActivity`: When false, activity labels are masked to generic "Available".
- `doNotDisturb`: Suppresses incoming invitation toasts and sound alerts.

## 3. Blocking Enforcement

Blocked users:
- Never receive presence updates from the blocker.
- Cannot view the blocker in the Online Friends list.
- Cannot send race invitations to the blocker.
- Are strictly excluded from being grouped into the same public matchmaking match.
