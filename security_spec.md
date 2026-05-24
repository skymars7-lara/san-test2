# Security Specification - Sanhyun Middle School Pumassi Dashboard

## 1. Data Invariants
- Anyone (even non-logged-in users/students) can read class, student, and comment data to view the dashboard.
- A user can register as a teacher by creating a document in `/teachers/{uid}`. They can only create their own UID document where `id` equals `request.auth.uid`.
- Upon initial registration, `isApproved` must be `false` unless the user's email is the system admin: `skymars7swd@gmail.com` (which gets auto-approved or allowed setup).
- Only approved teachers (`isApproved == true` on `/teachers/{uid}`) can modify scores (`students`), comment entries (`comments`), or class totals (`classes`).
- Only the specific admin `skymars7swd@gmail.com` can update another teacher's document to toggle their `isApproved` status to `true`.
- Any field that is updated must conform to proper datatype and value boundaries.

## 2. The Dirty Dozen Payloads (Negative Tests)
1. Unauthenticated client attempting to increment a student's help score directly. (Denied)
2. Unauthenticated client attempting to write or edit comments. (Denied)
3. Unapproved teacher (isApproved == false) attempting to increment student's score. (Denied)
4. Authenticated teacher trying to create/edit another teacher's user profile with `isApproved: true`. (Denied)
5. Non-admin attempting to approve another teacher by writing to `/teachers/{otherUid}`. (Denied)
6. Authenticated user attempting to register with ID spoofing (using someone else's UID logic). (Denied)
7. Writing comments with an content size > 1000 characters or missing fields. (Denied)
8. Registering teachers with negative or non-Boolean values for `isApproved`. (Denied)
9. Modifying a student document to inject dynamic non-integer types into score fields (e.g. string "100" instead of number). (Denied)
10. Attempting to bypass the ID format check on student or class IDs (using unsafe special symbol characters). (Denied)
11. Attempting to delete historic comment logs written by another teacher without being an administrator. (Denied)
12. Attempting to directly alter immutable fields like `createdAt` of a comment document. (Denied)
