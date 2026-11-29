/**
 * Phase 0 Adversarial Security Test Suite for Aai-Scan Firestore Rules.
 * Verifies all 12 "Dirty Dozen" attack payloads receive PERMISSION_DENIED.
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated PII Read',
    operation: 'get',
    path: '/users/uid_alice/patients/p_1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-Tenant PII Read',
    operation: 'get',
    path: '/users/uid_alice/patients/p_1',
    auth: { uid: 'uid_bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-Tenant Collection List Scrape',
    operation: 'list',
    path: '/users/uid_alice/patients',
    auth: { uid: 'uid_bob', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/users/uid_alice/patients/p_unverified',
    auth: { uid: 'uid_alice', email_verified: false },
    payload: { ownerId: 'uid_alice', name: 'Test Mother' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Identity Spoofing on Create',
    operation: 'create',
    path: '/users/uid_alice/patients/p_spoof',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: { ownerId: 'uid_bob', name: 'Spoofed Owner' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Shadow Ghost Field Injection on Create',
    operation: 'create',
    path: '/users/uid_alice/patients/p_ghost',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: { ownerId: 'uid_alice', name: 'Ghost Field', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow Field Injection on Update',
    operation: 'update',
    path: '/users/uid_alice/patients/p_1',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: { role: 'superadmin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable createdAt / ownerId Mutation',
    operation: 'update',
    path: '/users/uid_alice/patients/p_1',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: { ownerId: 'uid_bob', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery on Create',
    operation: 'create',
    path: '/users/uid_alice/patients/p_forged_time',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: { ownerId: 'uid_alice', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Path ID Poisoning',
    operation: 'create',
    path: '/users/uid_alice/patients/' + 'a'.repeat(180),
    auth: { uid: 'uid_alice', email_verified: true },
    payload: { ownerId: 'uid_alice', name: 'Oversized ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Value Poisoning & Array Exhaustion',
    operation: 'update',
    path: '/users/uid_alice/patients/p_1',
    auth: { uid: 'uid_alice', email_verified: true },
    payload: { remarks: 'x'.repeat(5000), dangerSigns: [12345] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Orphaned Subcollection Write Without Parent User Doc',
    operation: 'create',
    path: '/users/uid_orphan/patients/p_orphan',
    auth: { uid: 'uid_orphan', email_verified: true },
    payload: { ownerId: 'uid_orphan', name: 'Orphan Record' },
    expected: 'PERMISSION_DENIED',
  },
];
