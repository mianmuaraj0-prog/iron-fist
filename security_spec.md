# Iron Fist III — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Binding**: Every document in `/leaderboard/{userId}` and `/users/{userId}` MUST bind its path `{userId}` and internal `uid` field strictly to `request.auth.uid` on writes (unless elevated verified admin for moderation).
2. **PII Isolation**: `/leaderboard/{userId}` is readable for global rankings and MUST NEVER contain `email`, `phone`, or `address`. Any PII (`email`) is strictly isolated in `/users/{userId}` with owner-only `get` and zero `list` access.
3. **Immutability**: `uid` and `createdAt` are immutable once created. `createdAt` on create and `updatedAt` on create/update MUST equal server `request.time`.
4. **Type & Boundary Limits**: All strings have explicit `.size()` bounds; numeric counters (`wins`, `points`, `level`, `powerRating`, `coins`, `gems`) are strictly bounded non-negative integers; shadow/ghost fields are blocked via `keys().hasAll(...) && keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
5. **Verified Auth**: Write operations mandate `request.auth != null && request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Attack Payloads (All MUST Return PERMISSION_DENIED)
1. **Identity Spoofing**: Creating `/leaderboard/victimUid` with `uid: "victimUid"` while signed in as `attackerUid`.
2. **Shadow / Ghost Field Injection**: Creating `/leaderboard/attackerUid` with extra `"isAdmin": true` or `"verified": true`.
3. **Value Type Poisoning**: Updating `/leaderboard/attackerUid` setting `points: "999999"` (string instead of int).
4. **Negative / Overflow Numeric Poisoning**: Updating `points: -500` or `level: 999999`.
5. **Unverified Email Bypass**: Attempting write with `request.auth.token.email_verified == false`.
6. **Timestamp Spoofing**: Creating a document with client-forged `createdAt` != `request.time`.
7. **Immutable Field Tampering**: Updating `/leaderboard/attackerUid` to mutate `createdAt` or `uid`.
8. **ID Poisoning (Resource Exhaustion)**: Targeting `/leaderboard/${"A".repeat(200)}` or `/leaderboard/bad$id`.
9. **String Overflow (Denial of Wallet)**: Writing `displayName` of 5,000 characters.
10. **PII Leak Attempt (Get)**: Signed-in `attackerUid` reading `/users/victimUid`.
11. **PII Scrape Attempt (List)**: Signed-in `attackerUid` listing `/users` collection.
12. **Unbounded Arbitrary Update**: Updating `/users/attackerUid` with a forbidden field or missing `updatedAt == request.time`.
