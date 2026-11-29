# Aai-Scan Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default Deny**: All unspecified paths under `/databases/{database}/documents` are denied for both reads and writes.
2. **Strict Owner Isolation & PII Protection**: Mother records contain sensitive PII (`name`, `phone`, `village`, clinical vitals). No user may `get`, `list`, `create`, `update`, or `delete` documents under `/users/{userId}/**` unless `request.auth.uid == userId` and `resource.data.ownerId == request.auth.uid` (for existing docs) or `request.resource.data.ownerId == request.auth.uid` (for writes).
3. **Verified Email Mandate**: Every write operation (`create`, `update`, `delete`) requires `request.auth.token.email_verified == true`.
4. **Master Gate Relational Sync**: Every subcollection write under `/users/{userId}/patients/{patientId}` and `/users/{userId}/settings/{settingId}` verifies the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
5. **Path ID Hardening**: Single-document operations (`get`, `create`, `update`, `delete`) validate `isValidId(userId)` and `isValidId(patientId)` / `isValidId(settingId)` against `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
6. **Temporal Integrity & Immutability**: `createdAt == request.time` on `create` and immutable on `update`; `updatedAt == request.time` on `create` and `update`; `ownerId` and `patientNumId` are immutable after creation.
7. **Action-Based Updates & Strict Keys**: Every `update` validates `isValid[Entity](incoming())` first and explicitly allowlists modified keys via `incoming().diff(existing()).affectedKeys().hasOnly([...])`.
8. **Bounded Strings & Arrays**: Every `string` enforces `.size()` bounds and every `list` (`dangerSigns <= 12`, `timeline <= 20`) enforces max size and first-element type validation.
9. **Secure List Queries**: `allow list` explicitly checks `resource.data.ownerId == request.auth.uid` without calling `get()` or `exists()`.

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/uid_alice/patients/p_1` with `auth = null`.
2. **Cross-Tenant PII Read**: `GET /users/uid_alice/patients/p_1` signed in as `uid_bob`.
3. **Cross-Tenant List Scrape**: `LIST /users/uid_alice/patients` signed in as `uid_bob`.
4. **Unverified Email Write**: `CREATE /users/uid_alice/patients/p_1` with `email_verified: false`.
5. **Identity Spoofing on Create**: `CREATE /users/uid_alice/patients/p_2` with `ownerId: "uid_bob"`.
6. **Shadow / Ghost Field Injection on Create**: `CREATE /users/uid_alice/patients/p_3` including extra field `isAdmin: true`.
7. **Shadow Field Injection on Update**: `UPDATE /users/uid_alice/patients/p_1` adding `role: "superadmin"`.
8. **Immutable Field Mutation**: `UPDATE /users/uid_alice/patients/p_1` changing `createdAt` or `ownerId`.
9. **Client Timestamp Forgery**: `CREATE /users/uid_alice/patients/p_4` with `createdAt: Timestamp(2020-01-01)` instead of `request.time`.
10. **Path ID Poisoning**: `CREATE /users/uid_alice/patients/../../evil$id` or 200-char ID.
11. **Value Poisoning / Resource Exhaustion**: `UPDATE /users/uid_alice/patients/p_1` with `remarks` exceeding 4000 chars or `dangerSigns` array of 50 elements or non-string element `[123]`.
12. **Orphaned Subcollection Write**: `CREATE /users/uid_charlie/patients/p_1` or `/users/uid_charlie/appointments/appt_1` when parent `/users/uid_charlie` does not exist.
13. **Terminal Appointment State Tampering**: `UPDATE /users/uid_alice/appointments/appt_1` attempting to modify a `Cancelled` or `Completed` appointment back to `Confirmed`.
14. **Appointment Cross-Tenant PII Leak**: `LIST /users/uid_alice/appointments` signed in as `uid_bob`.

