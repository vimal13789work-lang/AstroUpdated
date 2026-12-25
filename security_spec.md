# AstroPI — Surya Panchang Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Root Account Ownership & PII Isolation**: A `/users/{userId}` document contains PII (`email`, `displayName`, `photoURL`) and may ONLY be read (`get`), created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId`. Listing `/users` is strictly denied (`allow list: if false`).
2. **Master Gate Relational Sync**: Every subcollection document under `/users/{userId}/{subcollection}/{docId}` (`profiles`, `partners`, `behaviourCheckIns`, `vedicJournals`, `sadhanaDays`, `settings`) requires the parent `/users/{userId}` document to exist (`exists(/databases/$(database)/documents/users/$(userId))`) for `get`, `create`, `update`, and `delete`.
3. **Zero Client Query Delegation**: Every `allow list` on a user subcollection strictly enforces `isVerifiedOwner(userId) && existing().userId == request.auth.uid` without calling `get()` or `exists()` inside `allow list` (avoiding O(n) read amplification).
4. **Identity Integrity & Immutability**: Every document MUST carry `userId == request.auth.uid`. On update, `userId`, `id` (or `dateKey`), and `createdAt` are immutable.
5. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on both create and update. Client-forged timestamps are rejected.
6. **Strict Schema & No Shadow Fields**: Every `create` enforces `hasAll([...]) && hasOnly([...])`; every `update` enforces `isValid[Entity](incoming())` AND named action branches using `incoming().diff(existing()).affectedKeys().hasOnly([...])`.
7. **Path & Size Hardening**: Every document ID path variable is guarded by `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `1..128` chars) on single-doc ops. Every string field has an explicit `.size()` bound, and every array field has an explicit `.size() <= MAX` bound with element-type checks.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Malicious Payload / Action | Expected Result |
|---|---------------|-------------|----------------------------|-----------------|
| 1 | **Unauthenticated Read** | `/users/u1/profiles/p1` | `auth == null` GET request | `PERMISSION_DENIED` |
| 2 | **Unverified Email Write** | `/users/u1` | `auth.uid == 'u1'`, `email_verified == false` CREATE | `PERMISSION_DENIED` |
| 3 | **Cross-User PII Read** | `/users/u2` | Authenticated `u1` attempts GET on `u2` | `PERMISSION_DENIED` |
| 4 | **Root Users Collection Scrape** | `/users` | Authenticated `u1` attempts LIST `/users` | `PERMISSION_DENIED` |
| 5 | **Identity Spoofing** | `/users/u1/profiles/p1` | `u1` creates profile with `userId: "u2"` | `PERMISSION_DENIED` |
| 6 | **Shadow / Ghost Field Injection** | `/users/u1/profiles/p1` | Valid profile + `{ "isAdmin": true }` on CREATE | `PERMISSION_DENIED` |
| 7 | **Orphaned Subcollection Write** | `/users/u1/vedicJournals/j1` | Creating journal before parent `/users/u1` exists | `PERMISSION_DENIED` |
| 8 | **ID Poisoning (1.5KB / Special Chars)** | `/users/u1/profiles/../../admin` | Invalid chars or >128 char doc ID | `PERMISSION_DENIED` |
| 9 | **Client Timestamp Forgery** | `/users/u1/behaviourCheckIns/b1` | `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()` | `PERMISSION_DENIED` |
| 10 | **Immutable Field Tampering** | `/users/u1/vedicJournals/j1` | UPDATE mutating `createdAt` or `userId` | `PERMISSION_DENIED` |
| 11 | **Value Poisoning on Update** | `/users/u1/behaviourCheckIns/b1` | UPDATE setting `energy: 999` or `note: "x".repeat(5000)` | `PERMISSION_DENIED` |
| 12 | **Unbounded Array / Invalid Habit Injection** | `/users/u1/sadhanaDays/2026-12-01` | `habits: ["a","b","c","d","e","f"]` (>5) or invalid habit ID | `PERMISSION_DENIED` |

## 3. Relationship Mapping (Phase 2)

- **Master Source of Truth**: `/users/{userId}` (UserAccount).
- **Child Subcollections**:
  - `/users/{userId}/profiles/{profileId}` -> Family & natal Kundali birth profiles
  - `/users/{userId}/partners/{partnerId}` -> Ashtakoota Guna Milan partner profiles
  - `/users/{userId}/behaviourCheckIns/{entryId}` -> Daily Vedic behaviour & mood logs
  - `/users/{userId}/vedicJournals/{journalId}` -> Private Vedic reflection journal
  - `/users/{userId}/sadhanaDays/{dateKey}` -> Daily Sadhana streak & Japa tracker
  - `/users/{userId}/settings/{settingId}` -> Homepage builder, theme, language, alerts, Bhakti preferences
  - `/users/{userId}/bodyScanSummaries/{profileId}` -> Compact palm/thumb/Samudrika biometric scan verdicts (no raw image blobs)
  - `/users/{userId}/accuracyFeedback/{feedbackId}` -> Per-Shastra prediction accuracy calibration logs

