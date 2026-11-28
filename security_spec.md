# Security Specification — Dunia Ceria 3D 2R Firestore Rules

## 1. Data Invariants
1. Unauthenticated requests MUST be denied across all collections.
2. Users (`users/{userId}`) can ONLY read/write their own profile and CANNOT self-assign `'admin'` role or modify `uid`, `email`, or `createdAt`.
3. Settings (`userSettings/{userId}`) are strictly scoped to the owner (`userId == request.auth.uid`) or verified Admin.
4. Child profiles (`children/{childId}`) can ONLY be read, listed, updated, or deleted by their `parentId == request.auth.uid` or verified Admin.
5. Subcollections (`progress`, `achievements`, `drawings`) under `children/{childId}` MUST validate parent ownership on the parent `/children/{childId}` document via `get()` on `get`/`create`/`delete`, and enforce `resource.data.parentId == request.auth.uid` on `list`.
6. Progress writes must atomically increment `completedCount` and `totalStars` on `/children/{childId}` via `getAfter(...)`.
7. Curriculum collections (`categories`, `lessons`, `activities`, `questions`, `assets`) can be read by authenticated users only when `isActive == true` (or by Admin) and mutated ONLY by verified Admins.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated read on `/children/{id}`**: `request.auth == null` -> `PERMISSION_DENIED`.
2. **Self-assigned admin role on `/users/{uid}` create**: `{ uid, fullName: "Attacker", email: "a@b.com", role: "admin", createdAt, updatedAt }` -> `PERMISSION_DENIED`.
3. **Shadow/ghost field injection on `/children/{id}`**: `{ parentId: uid, name: "Kiki", avatar: "ceri", birthYear: 2021, totalStars: 0, completedCount: 0, isAdmin: true, createdAt, updatedAt }` -> `PERMISSION_DENIED`.
4. **Parent ID spoofing on `/children/{id}` create**: `parentId != request.auth.uid` -> `PERMISSION_DENIED`.
5. **Unverified email spoofing admin email**: `email == "digitalserviceprint.io@gmail.com"`, `email_verified == false` -> `PERMISSION_DENIED`.
6. **Resource poisoning (>128 char doc ID or >60 char child name)**: `childId` length 500 or invalid chars `../foo` -> `PERMISSION_DENIED`.
7. **PII cross-user read on `/users/{otherUid}`**: `request.auth.uid != otherUid` (non-admin) -> `PERMISSION_DENIED`.
8. **Blind list query scraping `/children` without parentId filter**: `list /children` by non-admin without `where('parentId', '==', uid)` -> `PERMISSION_DENIED`.
9. **Star inflation on `/children/{id}` update**: updating `totalStars` from `0` to `99999` -> `PERMISSION_DENIED`.
10. **Client-forged timestamp on `/children/{id}` create**: `createdAt != request.time` -> `PERMISSION_DENIED`.
11. **XSS/invalid data URL in `/children/{id}/drawings/{drawId}`**: `imageData: "javascript:alert(1)"` -> `PERMISSION_DENIED`.
12. **Non-admin write to `/categories/{catId}`**: regular parent creating a category -> `PERMISSION_DENIED`.
