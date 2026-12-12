/**
 * Security Rule Verification Matrix for Iron Fist III (Firestore Rules v2)
 * Maps the 12 "Dirty Dozen" adversarial payloads to expected PERMISSION_DENIED outcomes.
 */

export interface SecurityTestCase {
  id: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  rationale: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01-identity-spoof',
    targetPath: 'leaderboard/victimUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isOwner(userId) rejects mismatch between request.auth.uid and {userId}/incoming().uid.',
  },
  {
    id: 'DD-02-ghost-field',
    targetPath: 'publicProfiles/attackerUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidPublicProfile checks keys().hasOnly(...) blocking injected fields.',
  },
  {
    id: 'DD-03-type-poisoning',
    targetPath: 'leaderboard/attackerUid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidLeaderboardEntry requires rankedMmr and points are int.',
  },
  {
    id: 'DD-04-bounds-overflow',
    targetPath: 'leaderboard/attackerUid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidLeaderboardEntry bounds points (0..100000000) and level (1..99).',
  },
  {
    id: 'DD-05-email-spoof-admin',
    targetPath: 'leaderboard/victimUid',
    operation: 'delete',
    expected: 'PERMISSION_DENIED',
    rationale: 'isAdmin() mandates request.auth.token.email_verified == true.',
  },
  {
    id: 'DD-06-timestamp-spoof',
    targetPath: 'globalChat/msg1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Requires incoming().createdAt == request.time.',
  },
  {
    id: 'DD-07-immutable-tamper',
    targetPath: 'users/attackerUid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'affectedKeys().hasOnly(...) and createdAt == existing().createdAt prevent tampering.',
  },
  {
    id: 'DD-08-id-poisoning',
    targetPath: 'rooms/invalid$id_too_long',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId(roomId) enforces <= 128 chars and ^[a-zA-Z0-9_\\-]+$.',
  },
  {
    id: 'DD-09-string-overflow',
    targetPath: 'globalChat/msg2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'text.size() <= 240 prevents payload exhaustion.',
  },
  {
    id: 'DD-10-pii-non-owner-get-list',
    targetPath: 'users/victimUid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'PII-containing users/{userId} restricts get to isOwner(userId) || isAdmin(), list: if false.',
  },
  {
    id: 'DD-11-room-hijack-finished-lock',
    targetPath: 'rooms/room1/signals/sig1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Master Gate isRoomParticipant(roomId) blocks non-participants; terminal state lock blocks updates to finished rooms.',
  },
  {
    id: 'DD-12-friend-request-spoof',
    targetPath: 'friendRequests/attacker__victim',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'Only existing().toUid while status == pending can accept/decline.',
  },
];
