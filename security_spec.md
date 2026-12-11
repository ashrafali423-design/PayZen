# PAYZEN Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict PII Isolation**: `submissions/{referenceId}` contains merchant PII (`contactName`, `email`, `phone`, `hstGstNumber`). Only verified admins (`isAdmin()`) may `get`, `list`, `update`, or `delete` documents in `submissions`.
2. **Zero-PII Public Status Lookup**: `submission_status/{referenceId}` contains NO PII (no name, email, phone, address, or tax ID). Public visitors may perform a single-document `get` ONLY with a valid Reference ID (`PZ-(QTE|APP)-[A-Z0-9]{6}`), and public `list` is strictly forbidden.
3. **Atomic Submission Pairing**: Creating a `submissions/{referenceId}` document MUST atomically create the corresponding `submission_status/{referenceId}` document (enforced via `existsAfter`), and vice versa.
4. **Admin Bootstrap & Verified Email Enforcement**: Admin privileges require `request.auth != null`, `request.auth.token.email_verified == true`, and either membership in `/admins/{uid}` or the bootstrapped owner email (`ashrafali423@gmail.com`). Self-assignment to `/admins` is denied.
5. **Immutable Audit Fields & Server Timestamps**: `createdAt` must equal `request.time` on creation and remain immutable on update. `updatedAt` must equal `request.time` on both create and update. `referenceId` and `kind` are immutable after creation.
6. **Public Initial State Lock**: Publicly created submissions and status documents MUST start with `status == 'new'` and `adminNotes == ''`. Public callers cannot pre-approve their own application or inject admin notes.
7. **Volumetric & Key Whitelisting**: Every document write validates `hasAll` and `hasOnly` keys (blocking ghost/shadow fields), enforces `.size()` bounds on every string and array, validates array element types, and enforces regex constraints on all document IDs.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Ghost Field Injection (Shadow Write)**: Creating a `submissions/PZ-QTE-1234AB` document with an extra `isVerified: true` field -> MUST be `PERMISSION_DENIED`.
2. **Pre-Approved Status Shortcutting**: Creating a `submissions/PZ-APP-1234AB` document with `status: 'approved'` instead of `'new'` -> MUST be `PERMISSION_DENIED`.
3. **PII Leak via Unauthenticated Get**: Calling `get` on `submissions/PZ-APP-1234AB` as an unauthenticated or non-admin signed-in user -> MUST be `PERMISSION_DENIED`.
4. **PII Scraping via List**: Calling `list` on `submissions` or `submission_status` as a non-admin -> MUST be `PERMISSION_DENIED`.
5. **Email Spoofing (Unverified Admin Email)**: Accessing admin endpoints with `request.auth.token.email == 'ashrafali423@gmail.com'` when `email_verified == false` -> MUST be `PERMISSION_DENIED`.
6. **Self-Assigned Admin Privilege Escalation**: Non-admin user writing their own UID into `/admins/{uid}` -> MUST be `PERMISSION_DENIED`.
7. **Orphaned Submission Write (Atomicity Bypass)**: Writing `submissions/PZ-QTE-9999AA` without atomically creating `submission_status/PZ-QTE-9999AA` in the same batch -> MUST be `PERMISSION_DENIED`.
8. **ID Poisoning / Resource Exhaustion**: Writing `terminals/{1500-char-junk-id}` or `submissions/../../etc/passwd` -> MUST be `PERMISSION_DENIED`.
9. **Oversized String Payload (Denial of Wallet)**: Creating a submission with a 5,000-character `notes` field (limit 1,500) -> MUST be `PERMISSION_DENIED`.
10. **Forged Client Timestamp**: Creating a submission with a backdated client `createdAt` instead of `request.time` -> MUST be `PERMISSION_DENIED`.
11. **Immutable Field Tampering**: Admin or non-admin attempting to alter `referenceId`, `kind`, or `createdAt` during an update -> MUST be `PERMISSION_DENIED`.
12. **Value Poisoning on Catalog Update**: Updating `terminals/clover-flex` with `specs: [12345]` (wrong element type) or `specs` array exceeding 12 items -> MUST be `PERMISSION_DENIED`.
