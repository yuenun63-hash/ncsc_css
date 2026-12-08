# Security Specification — Camp Live Schedule

## 1. Data Invariants
1. **Owner & Admin Write Authority**: Only verified signed-in users (`email_verified == true`) can create `/camps/{campId}` with `ownerId == request.auth.uid`, and only the camp owner or a bootstrapped/registered admin can update or delete it.
2. **Immutable Ownership & Creation Timestamp**: `ownerId` and `createdAt` can never be mutated after document creation.
3. **Server-Enforced Timestamps**: `createdAt` (on create) and `updatedAt` (on create/update) must equal `request.time`.
4. **No PII Exposure**: `/camps/{campId}` stores zero PII (no email, phone, or physical address), making single-document `get` by explicit `campId` safe for attendees and projection displays while restricting `list` queries strictly to the owner or admin.
5. **Bounded Arrays & Strings**: `days` is bounded to 1–14 items, `sessions` to 0–40 items, `teamGroups` to 0–20 items, `campTitle` to 1–120 chars, and `campDate` strictly matches `YYYY-MM-DD`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Creating `/camps/camp-1` with `request.auth == null`.
2. **Unverified Email Create**: Creating `/camps/camp-1` when `request.auth.token.email_verified == false`.
3. **Owner Spoofing**: Creating `/camps/camp-1` with `ownerId: "victim-uid"` instead of `request.auth.uid`.
4. **Shadow Field Injection**: Creating/updating `/camps/camp-1` with an extra field `isOfficial: true`.
5. **ID Poisoning**: Creating `/camps/` with a 200-char or invalid-char document ID `bad$id`.
6. **Unauthorized List Scraping**: Unauthenticated or non-owner `list` query on `/camps` without `where('ownerId', '==', uid)`.
7. **Unauthorized Update by Another User**: Signed-in non-owner updating `/camps/camp-1`.
8. **Ownership Hijack on Update**: Owner attempting to change `ownerId` during `update`.
9. **Timestamp Forgery**: Providing a client timestamp for `createdAt` or `updatedAt` instead of `request.time`.
10. **Oversized Title / Denial of Wallet**: Setting `campTitle` to a 5,000-character string.
11. **Invalid Date Format**: Setting `campDate` to `"not-a-date"`.
12. **Self-Assigned Admin Escalation**: Non-admin user creating `/admins/{uid}` to grant themselves admin privileges.
