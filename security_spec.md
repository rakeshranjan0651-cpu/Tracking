# Security Specification — SevaTrack 2025–26

## 1. Data Invariants
1. **Strict Multi-Tenant Ownership**: Every `ServiceRecord` and `UploadBatch` must carry `ownerId == request.auth.uid`. Users can only read, list, create, update, or delete their own records.
2. **Verified Email Gate**: All mutations require `request.auth != null` and `request.auth.token.email_verified == true`.
3. **2025 vs 2026 Service Schedule Invariant**:
   - If `year == "2025"`, `requiredServices` must equal `2` (`service1Done` and `service2Done` are booleans).
   - If `year == "2026"`, `requiredServices` must equal `1`, `service2Done` must be `false`, and `service2Date` must be `""`.
4. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` can never be mutated on update; `createdAt` must equal `request.time` on create and `updatedAt` must equal `request.time` on create and update.
5. **Path ID & Payload Size Hardening**: All document IDs must match `^[a-zA-Z0-9_\-]+$` (max 128 chars) and every string field is bounded by `maxLength`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/serviceRecords/rec_1` with `request.auth == null`.
2. **Cross-Owner Spoof**: Create `/serviceRecords/rec_2` with `ownerId: "victim_uid"` while authenticated as `"attacker_uid"`.
3. **Unverified Email Write**: Create `/serviceRecords/rec_3` with `email_verified: false`.
4. **Shadow Field Injection**: Create `/serviceRecords/rec_4` with valid fields plus `isAdmin: true`.
5. **2026 Second-Service Bypass**: Create `/serviceRecords/rec_5` with `year: "2026"`, `requiredServices: 1`, `service2Done: true`.
6. **2025 Required-Count Mismatch**: Create `/serviceRecords/rec_6` with `year: "2025"`, `requiredServices: 1`.
7. **Client Timestamp Forgery**: Create `/serviceRecords/rec_7` with `createdAt` set to a client-chosen timestamp instead of `request.time`.
8. **ID Poisoning**: Create `/serviceRecords/invalid$$id` or a 500-char ID.
9. **Oversized String Exhaustion**: Create `/serviceRecords/rec_8` with `notes` > 300 characters.
10. **Owner Reassignment on Update**: Update `/serviceRecords/rec_1` attempting to change `ownerId`.
11. **Immutable `createdAt` Tampering**: Update `/serviceRecords/rec_1` attempting to modify `createdAt`.
12. **Blanket List Query**: List `/serviceRecords` without filtering by `ownerId == request.auth.uid`.
