# BloodBridge Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: Donor phone numbers, email addresses, exact ages, and full pincodes live exclusively in `donors_private/{donorId}` and are readable only by `ownerUid` or verified admins. `donors_public/{donorId}` never stores phone numbers, emails, or street addresses.
2. **No Self-Verification / Self-Admin Escalation**: Regular users cannot set `role: 'admin'` on `users/{uid}`, cannot write to `admins/{uid}`, and cannot mark `verified: true` on `donors_public` or `emergency_requests` during create or update (only `isAdmin()` can verify records).
3. **Consent-Gated Contact Exchange**: `contact_requests/{contactId}` is readable only by `requesterUid`, `donorOwnerUid`, or `isAdmin()`. Only the donor (`donorOwnerUid`) or `isAdmin()` can approve/decline and populate `sharedContact`.
4. **Immutable Ownership & Server Timestamps**: `ownerUid`, `requesterUid`, `organizerUid`, `createdAt` cannot be modified after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
5. **Terminal State Locking**: Once an `emergency_request` is `'fulfilled'` or `'closed'`, a `blood_camp` is `'completed'` or `'cancelled'`, or a `contact_request` is `'declined'` or `'connected'`, non-admins cannot reopen or alter it.

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Unauthenticated Donor Create**: Anonymous client creates `donors_public/d1` -> Rejected (`!isSignedIn()`).
2. **Self-Admin Role Escalation**: User creates `users/{uid}` with `role: 'admin'` -> Rejected (`role == 'user'`).
3. **Self-Verification Bypass**: User creates `donors_public/d1` with `verified: true` -> Rejected (`verified == false` required for non-admin).
4. **Shadow Field Injection**: User creates `donors_public/d1` with extra key `shadowFlag: true` -> Rejected (`hasOnly(...)`).
5. **PII Cross-Read**: User B reads `donors_private/d_userA` -> Rejected (`ownerUid != request.auth.uid && !isAdmin()`).
6. **Requester Self-Approving Contact**: Requester updates `contact_requests/c1` to `status: 'approved'` -> Rejected (only `donorOwnerUid` or `isAdmin()` can approve).
7. **Spoofed Owner UID**: User A creates `donors_public/d2` with `ownerUid: 'userB'` -> Rejected (`ownerUid == request.auth.uid`).
8. **Backdated Timestamp**: User creates `emergency_requests/e1` with `createdAt` in the past -> Rejected (`createdAt == request.time`).
9. **ID Poisoning**: User creates `donors_public/bad..id$$$` -> Rejected (`!isValidId(donorId)`).
10. **Sample Record Impersonation**: Non-admin creates `donors_public/d3` with `isSample: true` -> Rejected (`isSample == false` for non-admin).
11. **Terminal State Reopen**: Non-admin updates `emergency_requests/e1` when existing `status == 'closed'` -> Rejected.
12. **Blanket Contact Request Scrape**: User C runs `list` query on `contact_requests` without `where` matching `requesterUid` or `donorOwnerUid` -> Rejected.
