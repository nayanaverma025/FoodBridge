# FoodBridge Security Specification

## 1. Data Invariants
1. **Role & Admin Integrity**: Users can register with roles `donor`, `ngo`, or `volunteer`, but can never self-assign `admin` unless verified via the bootstrapped admin check (`request.auth.token.email_verified == true && request.auth.token.email == 'naynaverma025@gmail.com'` or `/admins/{uid}`).
2. **PII Isolation**: `/users/{userId}` contains personal email/phone/address and is strictly restricted on `get` to `isOwner(userId) || isAdmin()`, and `list` to `isAdmin()`.
3. **Donation Safety & Ownership**: Every `/donations/{donationId}` document requires `safetyConfirmed == true`, `donorId == request.auth.uid`, valid status enum, and bounded field lengths.
4. **Single-Reservation Lock**: Once a donation reaches `ACCEPTED` (or beyond), its `acceptedNgoId` and `acceptedRequestId` are locked; no other NGO can overwrite or claim it.
5. **Terminal State Locking**: Donations in `COMPLETED`, `CANCELLED`, or `EXPIRED` states cannot be mutated by non-admins.
6. **Temporal Integrity**: `createdAt` and `updatedAt` timestamps on Firestore writes are strictly validated against `request.time`.
7. **Deterministic Duplicate Request Prevention**: `/donationRequests/{requestId}` requires `requestId == donationId + '_' + request.auth.uid` (or strictly owned by `ngoId == request.auth.uid`), preventing an NGO from spamming duplicate requests for the same donation.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Privilege Escalation on User Create**: Creating `/users/u1` with `{ role: 'admin' }` by non-admin.
2. **Role Tampering on User Update**: Updating `/users/u1` changing `role` to `'admin'`.
3. **Shadow Ghost Field Injection**: Creating `/donations/d1` with an extra field `{ isFeatured: true }`.
4. **PII Harvesting List Query**: Non-admin listing `/users` collection.
5. **Identity Spoofing on Donation**: Creating `/donations/d2` with `donorId: 'someone_else'`.
6. **Unconfirmed Food Safety**: Creating `/donations/d3` with `safetyConfirmed: false`.
7. **Double Reservation Overwrite**: Non-donor NGO updating `/donations/d1` from `ACCEPTED` back to `AVAILABLE` or changing `acceptedNgoId`.
8. **Terminal State Bypass**: Donor updating `/donations/d1` after `status == 'COMPLETED'`.
9. **Path Variable ID Poisoning**: Reading or writing `/donations/invalid..id/..` or >128 char ID.
10. **Forged Request Ownership**: Creating `/donationRequests/req1` with `ngoId: 'other_ngo_uid'`.
11. **Orphaned Donation Request**: Creating `/donationRequests/req2` referencing non-existent `donationId`.
12. **Client Timestamp Forgery**: Creating `/donations/d4` with backdated `createdAt` instead of `request.time`.
