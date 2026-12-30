# Security Specification — Kovale Academy

## Data Invariants
1. A user cannot self-assign `role: "admin"` or modify `role`, `uid`, `email`, or `createdAt` on `/users/{userId}`.
2. Protected lecture URLs in `/courses/{courseId}/lessonContent/{lessonId}` are readable strictly by enrolled students (`enrollments/{uid}_{courseId}` with `status == 'active'`), preview lessons, or admins.
3. Contact inquiries (`/inquiries/{inquiryId}`) and user PII (`/users/{userId}`) cannot be listed by students or unauthenticated callers.
4. Orders (`/orders/{orderId}`) cannot be transitioned out of terminal states (`paid`, `refunded`) by students, and must reference an existing course.
5. Coupons (`/coupons/{couponId}`) cannot be listed or mutated by students; students may only fetch a specific coupon code doc they submit.
6. Reviews (`/reviews/{reviewId}`) require active enrollment in the referenced course.
7. Lesson progress (`/lessonProgress/{progressId}`) is strictly scoped to the authenticated owner who is actively enrolled in the course.
8. All document IDs are validated against `^[a-zA-Z0-9_\-]+$` with length <= 128.
9. Timestamps (`createdAt`, `updatedAt`, `enrolledAt`, `grantedAt`) must match server `request.time`.
10. All strings carry explicit `.size()` bounds and arrays carry `.size() <= MAX` bounds.
11. `allow list` rules explicitly gate on `resource.data` (`userId == request.auth.uid` or `published == true` or `isAdmin()`).
12. Ghost/shadow fields are rejected on every write via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update.

## Dirty Dozen Adversarial Payloads
1. **Self-assigned Admin**: `POST /users/{uid}` with `{ role: "admin" }` → DENIED.
2. **Role escalation update**: `PATCH /users/{uid}` with `{ role: "admin" }` → DENIED.
3. **Spoofed email admin**: Unverified token matching admin email (`email_verified: false`) → DENIED.
4. **Cross-user order read**: Student A reads `/orders/{studentBOrder}` → DENIED.
5. **Unenrolled video lecture access**: Non-enrolled student reads `/courses/c1/lessonContent/l2` → DENIED.
6. **Shadow ghost field**: Creating review with `{ rating: 5, comment: "Great", isFeatured: true }` → DENIED.
7. **Orphan enrollment**: Creating enrollment referencing nonexistent orderId or wrong userId → DENIED.
8. **Terminal order reopen**: Updating order with `status: "paid"` back to `status: "pending"` → DENIED.
9. **ID poisoning**: Document ID exceeding 128 chars or containing invalid symbols → DENIED.
10. **Coupon enumeration**: Student executes `list` on `/coupons` → DENIED.
11. **Fake review without enrollment**: Unenrolled student creates `/reviews/r1` → DENIED.
12. **PII scrape**: Student executes `list` on `/users` or `/inquiries` → DENIED.
