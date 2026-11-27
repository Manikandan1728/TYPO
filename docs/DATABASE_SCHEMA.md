# Wordpace — Database Schema & Entity-Relationship Architecture

## 1. Overview
Wordpace Phase 5 establishes a normalized relational database schema modeled in Prisma ORM for PostgreSQL. It models user identity, authentication sessions, player profiles, cloud writing history, typing records, personal records, social friendships, friend requests, and user blocks.

---

## 2. Entity-Relationship Diagram (Mermaid)

```mermaid
erDiagram
    User ||--o| Profile : "has"
    User ||--o| UserPreferences : "configures"
    User ||--o{ Session : "authenticates"
    User ||--o{ WritingSession : "composes"
    User ||--o{ TypingSession : "races"
    User ||--o{ PersonalRecord : "achieves"
    User ||--o{ CharacterStatistic : "tracks"
    User ||--o{ FriendRequest : "sends/receives"
    User ||--o{ BlockedUser : "blocks"
    User ||--o{ ImportBatch : "migrates"

    WritingSession ||--o| EssayEvaluation : "evaluated by"
    TypingSession ||--o| RaceResult : "participates in"

    User {
        string id PK
        string email UK
        string passwordHash
        enum accountStatus
        datetime emailVerifiedAt
        datetime createdAt
        datetime updatedAt
    }

    Profile {
        string id PK
        string userId FK,UK
        string username UK
        string displayName
        string avatar
        string bio
        enum visibility
        datetime createdAt
        datetime updatedAt
    }

    Session {
        string id PK
        string userId FK
        string tokenHash UK
        datetime expiresAt
        datetime createdAt
        datetime lastUsedAt
        datetime revokedAt
    }

    WritingSession {
        string id PK
        string userId FK
        string clientSessionId
        string topic
        string category
        string difficulty
        text essayText
        int duration
        json metrics
        datetime createdAt
        datetime completedAt
    }

    EssayEvaluation {
        string id PK
        string writingSessionId FK,UK
        string provider
        string model
        string rubricVersion
        string evaluationType
        float overallScore
        json criteria
        json annotations
        datetime createdAt
    }

    TypingSession {
        string id PK
        string userId FK
        string clientSessionId
        string mode
        string passageId
        int passageVersion
        float duration
        float grossWpm
        float correctWpm
        float netWpm
        float accuracy
        float consistency
        json metrics
        datetime completedAt
    }

    RaceResult {
        string id PK
        string typingSessionId FK,UK
        string raceType
        string difficulty
        int finishPosition
        int participantCount
        float completionTime
        string verificationStatus
        datetime createdAt
    }

    PersonalRecord {
        string id PK
        string userId FK
        string compatibilityKey
        string metricType
        float metricValue
        datetime achievedAt
    }

    Friendship {
        string id PK
        string userAId
        string userBId
        string canonicalUserPair UK
        datetime createdAt
    }

    FriendRequest {
        string id PK
        string senderId FK
        string receiverId FK
        enum status
        datetime createdAt
        datetime respondedAt
    }

    BlockedUser {
        string id PK
        string blockerId FK
        string blockedUserId FK
        datetime createdAt
    }

    ImportBatch {
        string id PK
        string userId FK
        string clientImportId
        string status
        int importedCount
        datetime createdAt
    }
```

---

## 3. Data Integrity & Constraints
1. **Case-Insensitive Uniqueness:** Emails and usernames are normalized to lowercase prior to persistence.
2. **Canonical Friendship Pairs:** Friendships enforce composite canonical ordering `min(userA, userB) + ":" + max(userA, userB)`, preventing duplicate friendship rows.
3. **Cascade Deletion:** Account deletion cascades through Profile, Sessions, Writing, Typing, and Social records.
4. **Idempotency Keys:** `clientSessionId` and `clientImportId` prevent accidental duplicate ingestion during client data migration.
