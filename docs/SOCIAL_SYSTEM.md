# Social Infrastructure & Player Community

## 1. Overview
Phase 5 introduces friend relationships, player discovery, incoming/outgoing request lifecycles, and user blocking.

---

## 2. Canonical Friendship Model
To prevent symmetric duplication (e.g. User A is friends with User B, and User B is friends with User A stored as two separate records), Wordpace enforces a single canonical pair:

$$\text{canonicalUserPair} = \min(\text{userAId}, \text{userBId}) + \text{":"} + \max(\text{userAId}, \text{userBId})$$

This guarantees exactly one row per friendship and enforces a unique constraint in the database.

---

## 3. Friend Request Lifecycle

```
[User A] --- (Send Request) ---> [FriendRequest (PENDING)]
                                      │
                 ┌────────────────────┴────────────────────┐
                 ▼                                         ▼
            [User B Accepts]                          [User B Declines]
                 │                                         │
                 ▼                                         ▼
     [FriendRequest (ACCEPTED)]               [FriendRequest (DECLINED)]
                 │
                 ▼
     [Friendship (Canonical Pair)]
```

---

## 4. User Blocking & Privacy Protection
- Blocking a player immediately dissolves any existing friendship.
- Any pending incoming or outgoing friend requests between the two users are cancelled.
- Blocked players cannot discover the blocker in search queries or view their profile.
