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
    targetPath: 'leaderboard/attackerUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidLeaderboardEntry checks keys().hasOnly(...) blocking injected fields.',
  },
  {
    id: 'DD-03-type-poisoning',
    targetPath: 'leaderboard/attackerUid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidLeaderboardEntry requires points is int.',
  },
  {
    id: 'DD-04-bounds-overflow',
    targetPath: 'leaderboard/attackerUid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidLeaderboardEntry bounds points (0..100000000) and level (1..99).',
  },
  {
    id: 'DD-05-unverified-email',
    targetPath: 'leaderboard/attackerUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isVerifiedUser() requires request.auth.token.email_verified == true.',
  },
  {
    id: 'DD-06-timestamp-spoof',
    targetPath: 'leaderboard/attackerUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'Requires incoming().createdAt == request.time && incoming().updatedAt == request.time.',
  },
  {
    id: 'DD-07-immutable-tamper',
    targetPath: 'leaderboard/attackerUid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'affectedKeys().hasOnly(...) and createdAt == existing().createdAt prevent tampering.',
  },
  {
    id: 'DD-08-id-poisoning',
    targetPath: 'leaderboard/invalid$id_too_long',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidId(userId) enforces <= 128 chars and ^[a-zA-Z0-9_\\-]+$.',
  },
  {
    id: 'DD-09-string-overflow',
    targetPath: 'leaderboard/attackerUid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    rationale: 'displayName.size() <= 40 prevents 1MB payload exhaustion.',
  },
  {
    id: 'DD-10-pii-non-owner-get',
    targetPath: 'users/victimUid',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    rationale: 'PII-containing users/{userId} restricts get strictly to isOwner(userId) || isAdmin().',
  },
  {
    id: 'DD-11-pii-collection-list',
    targetPath: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    rationale: 'users collection explicitly forbids list queries.',
  },
  {
    id: 'DD-12-update-gap-shadow-key',
    targetPath: 'users/attackerUid',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    rationale: 'isValidUserProfile(incoming()) + affectedKeys().hasOnly(...) blocks unapproved keys.',
  },
];
