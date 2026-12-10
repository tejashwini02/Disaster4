# RESQ Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Ownership**: Every operational document (`emergencies`, `supplies`, `suppliers`, `vehicles`, `reliefRequests`, `routes`, `agentLogs`) MUST carry `ownerId == request.auth.uid` on creation, and `ownerId` is immutable after creation.
2. **Verified Email Gate**: All mutations (`create`, `update`, `delete`) require an authenticated user with `request.auth.token.email_verified == true`.
3. **PII Isolation**: User email addresses reside exclusively in `/users/{userId}/private/{docId}` and are readable/writable only by the owning user or an admin.
4. **Role Escalation Prevention**: Users cannot self-assign `role: "admin"` on `/users/{userId}` creation or modify `role` on update; admin elevation is governed strictly by `/admins/{uid}` or the bootstrapped admin email (`tejup2928@gmail.com` with `email_verified == true`).
5. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and remain immutable; `updatedAt` must equal `request.time` on creation and every update.
6. **Terminal State Locking**: Once a `reliefRequests` document reaches `status == "Delivered"`, or an `emergencies` document reaches `status == "Resolved"`, non-admin updates are blocked.
7. **Bounded Payloads & Strict Schemas**: Every string has explicit `.size()` bounds, arrays are bounded (`<= 10` or `<= 8`), and unexpected shadow keys are rejected via `keys().hasAll(...) && keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.
8. **Secure List Queries**: Every `allow list` rule explicitly enforces `resource.data.ownerId == request.auth.uid || isAdmin()`.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Create**: `emergencies/e1` with `ownerId: "victim-uid"` when signed in as `"attacker-uid"` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: `supplies/s1` create when `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
3. **Self-Assigned Admin Escalation**: `users/attacker` create with `role: "admin"` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection**: `reliefRequests/r1` create including extra key `isAdminApproved: true` -> `PERMISSION_DENIED`.
5. **Path ID Poisoning**: `vehicles/bad$id!withSpaces` create -> `PERMISSION_DENIED`.
6. **Timestamp Forgery**: `emergencies/e2` create with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
7. **Immutable Owner Mutation**: `supplies/s1` update attempting to change `ownerId` -> `PERMISSION_DENIED`.
8. **Terminal State Overwrite**: `reliefRequests/r_delivered` update by non-admin after `status == "Delivered"` -> `PERMISSION_DENIED`.
9. **Unbounded Array Resource Poisoning**: `emergencies/e3` with `requiredSupplies` containing 25 items -> `PERMISSION_DENIED`.
10. **PII Cross-User Read**: `users/victim/private/info` get by another signed-in non-admin user -> `PERMISSION_DENIED`.
11. **Unscoped List Query**: `emergencies` list query without `where('ownerId', '==', uid)` -> `PERMISSION_DENIED`.
12. **Value Type Poisoning on Update**: `routes/rt1` update setting `humanVerified: "yes"` (string instead of bool) -> `PERMISSION_DENIED`.
