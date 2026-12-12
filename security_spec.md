# Iron Fist III — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Binding**: Every user-owned document in `/leaderboard/{userId}`, `/users/{userId}`, and `/publicProfiles/{userId}` MUST bind `{userId}` and internal `uid` strictly to `request.auth.uid` on writes (except verified admin moderation).
2. **PII Isolation**: `/leaderboard/{userId}` and `/publicProfiles/{userId}` are zero-PII and MUST NEVER store `email`, `phone`, or `address`. Email is strictly isolated inside `/users/{userId}` with owner-only `get` and `list: if false`.
3. **Master Gate Relational Sync**:
   - `/rooms/{roomId}/messages/{msgId}` and `/rooms/{roomId}/signals/{signalId}` check parent `/rooms/{roomId}` to verify `request.auth.uid` is `hostUid` or `guestUid`.
   - `/clans/{clanId}/messages/{msgId}` checks `/clans/{clanId}/members/$(request.auth.uid)` existence.
4. **Terminal State Locking**: Once a `rooms/{roomId}` reaches `status == 'finished'` or `friendRequests/{reqId}` leaves `'pending'`, state-transition updates are locked.
5. **Temporal Integrity & Bounded Arrays**: `createdAt == request.time` on create, `updatedAt == request.time` on updates, and array fields (`unlockedFighters`, `unlockedStages`, `ownedCosmetics`, `claimedAchievements`, `hostTeamIds`, `guestTeamIds`) enforce strict `.size() <= MAX` and first-element type validation.
6. **Multi-Provider Auth Support**: Supports Google, Facebook, and Anonymous Guest login (`isSignedIn()`), while administrative escalation strictly enforces `isVerifiedUser()` (`request.auth.token.email_verified == true` AND trusted admin email/collection).

## 2. The "Dirty Dozen" Attack Payloads (All MUST Return PERMISSION_DENIED)
1. **Identity Spoofing**: Creating `/leaderboard/victimUid` with `uid: "victimUid"` while signed in as `attackerUid`.
2. **Shadow / Ghost Field Injection**: Writing extra `"isAdmin": true` on `/publicProfiles/{uid}` or `/users/{uid}`.
3. **Value Type Poisoning**: Updating `rankedMmr: "9999"` (string instead of int).
4. **Negative / Overflow Numeric Poisoning**: Updating `points: -500` or `level: 999`.
5. **Email Spoofing Admin Escalation**: Attempting admin actions with unverified email claim (`email_verified == false`).
6. **Timestamp Spoofing**: Creating a chat/room/profile document with forged client `createdAt != request.time`.
7. **Immutable Field Tampering**: Mutating `createdAt`, `uid`, `hostUid`, or `fromUid` during an update.
8. **ID Poisoning (Resource Exhaustion)**: Targeting `/rooms/${"A".repeat(200)}` or `/clans/bad$id`.
9. **String / Signal Exhaustion**: Writing `globalChat` text > 240 chars or `WebRtcSignal.payload` > 8192 chars.
10. **PII Leak Attempt (Get & List)**: Non-owner reading `/users/victimUid` or listing `/users`.
11. **Room Hijack & Terminal State Tampering**: Non-participant posting to `/rooms/{roomId}/signals`, or modifying a `'finished'` room.
12. **Friend Request Impersonation**: Creating `/friendRequests/{id}` with `fromUid != request.auth.uid`, or accepting someone else's pending request where `toUid != request.auth.uid`.
