# Cloud Persistence & Multi-Tenant Data Isolation

## 1. Overview
Wordpace Phase 5 transitions completed writing and typing sessions to cloud persistence while strictly enforcing multi-tenant isolation.

---

## 2. Multi-Tenant Authorization Rules
1. **Identity Derived Exclusively from Session:** The backend never trusts a `userId` supplied in request bodies or query parameters. The authenticated user identity is derived strictly from the verified session cookie:
   ```typescript
   const userId = req.user!.id
   ```
2. **Strict Query Scoping:** All database read, update, and delete queries must include the authenticated `userId`:
   ```typescript
   async getWritingSessionById(sessionId: string, userId: string) {
     const w = this.writingSessions.get(sessionId)
     if (!w || w.userId !== userId) return null
     return w
   }
   ```
3. **404 Over 403 on Cross-Tenant Access:** Probing another user's session ID returns a `404 Not Found` rather than `403 Forbidden`, preventing resource existence probing.
