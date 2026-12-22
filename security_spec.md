# SACE LMS Security Specification

## 1. Data Invariants
- Every user profile (`/users/{uid}`) is private to its owner (`uid == request.auth.uid`) or an administrator. Users cannot self-assign `role: "admin"` or `role: "trainer"` during profile creation or updates.
- Independent trainer public profiles (`/trainerProfiles/{trainerId}`) contain zero personal email/phone PII and cannot be self-approved (`verificationStatus` starts as `"pending"`).
- Independent trainer courses (`/courses/{courseId}`) cannot be self-approved (`approvalStatus` must be `"draft"` or `"pending"` on creation by non-admins) and are only publicly readable when `approvalStatus == "approved"`.
- Paid course enrolments cannot be unlocked (`paymentStatus: "verified"`) directly by a student client write; only free approved courses allow immediate direct enrolment with `paymentStatus: "free"`.
- Certificates (`/certificates/{certificateId}`) allow public `get` lookup by exact certificate ID for QR verification, while `list` is strictly scoped to owner or admin to prevent scraping.
- Contact messages (`/contactMessages/{messageId}`) allow public validated creation, while reads and lists are restricted to administrators.
- All timestamps (`createdAt`, `updatedAt`, `enrolledAt`) are checked against server `request.time`.

## 2. Adversarial Scenarios ("Dirty Dozen" Blocked Payloads)
1. **Self-Admin Escalation**: Student creates `/users/abc` with `{ role: "admin" }` -> `PERMISSION_DENIED`.
2. **Role Mutation on Update**: Student updates `/users/abc` changing `role` from `"student"` to `"admin"` -> `PERMISSION_DENIED`.
3. **Shadow Field Injection**: Student updates `/users/abc` with extra field `{ isVerified: true }` -> `PERMISSION_DENIED`.
4. **Trainer Self-Approval**: Trainer creates `/trainerProfiles/t1` with `{ verificationStatus: "approved" }` -> `PERMISSION_DENIED`.
5. **Course Self-Approval**: Trainer creates `/courses/c1` with `{ source: "trainer", approvalStatus: "approved" }` -> `PERMISSION_DENIED`.
6. **Paid Course Bypass**: Student creates `/enrollments/e1` for a paid course with `{ paymentStatus: "verified", amountAud: 0 }` -> `PERMISSION_DENIED`.
7. **PII Blanket Read**: Non-owner student calls `get /users/otherUid` or `list /users` -> `PERMISSION_DENIED`.
8. **Certificate Scraping**: Anonymous user calls `list /certificates` -> `PERMISSION_DENIED`.
9. **Identity Spoofing**: Student creates `/plannerTasks/t1` with `userId: "victimUid"` -> `PERMISSION_DENIED`.
10. **ID Poisoning**: Attacker creates `/courses/<200-char-junk>` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Student creates `/assessments/a1` with backdated `createdAt` -> `PERMISSION_DENIED`.
12. **Contact Inbox Leak**: Student calls `list /contactMessages` -> `PERMISSION_DENIED`.

## 3. Role Definitions
- `isAdmin()`: `isSignedIn()` AND either `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` OR (`request.auth.token.email == 'connectadmissions.app@gmail.com'` && `request.auth.token.email_verified == true`).
- `isOwner(uid)`: `isSignedIn() && request.auth.uid == uid`.
