# Kovale Academy — Architecture & Folder Structure

## System Overview
Kovale Academy is structured into three clear layers:
1. **Student Website (`/src/pages`)**: Homepage, catalog with search/filters, course details & Razorpay checkout, enrollment-gated video learning player, pricing, about, contact, authentication, student dashboard, payment history, and profile editor.
2. **Admin Console (`/src/pages/AdminDashboardPage.tsx`)**: Analytics dashboard with Recharts visualizations, course & lesson management, category & instructor management, student roster, order & payment audit table, coupons, contact inquiries, and platform settings.
3. **Backend API & Data Layer (`/server`, `/server.ts`, `firestore.rules`)**: Modular Express REST API with Zod validation, Helmet security headers, strict CORS allowlisting, rate limiting, server-authoritative pricing, real Razorpay order creation, HMAC-SHA256 payment signature verification, webhook signature verification, and hardened Firestore security rules.

## Project Structure
```text
/
├── docs/
│   ├── ARCHITECTURE.md         # System architecture, API map & security safeguards
│   └── DEPLOYMENT.md           # Production deployment & PostgreSQL/Vercel/Render guide
├── server/
│   ├── config/env.ts           # Strict environment variable access
│   ├── middleware/
│   │   ├── errorHandler.ts     # Structured HTTP errors & Bearer token guard
│   │   └── security.ts         # Helmet, CORS allowlist, and rate limiters
│   ├── routes/api.ts           # REST endpoints (/api/*)
│   ├── services/
│   │   ├── couponService.ts    # Authoritative discount & GST integer math
│   │   └── paymentService.ts   # Razorpay Orders API, HMAC & webhook verification
│   └── validators/schemas.ts   # Zod input validation schemas
├── src/
│   ├── components/             # Navbar, Footer, CourseCard, MediaCover, ErrorBoundary
│   ├── context/AuthContext.tsx # Firebase Auth state & RBAC detection
│   ├── lib/
│   │   ├── firebase.ts         # Firebase SDK init, testConnection & structured errors
│   │   ├── firestoreApi.ts     # Scoped Firestore CRUD helpers
│   │   ├── format.ts           # Currency, date, slug, and URL validation helpers
│   │   ├── seedData.ts         # Explicit admin-triggered starter curriculum seed
│   │   └── types.ts            # Shared TypeScript domain interfaces
│   ├── pages/                  # Student, auth, learning player, and admin views
│   ├── App.tsx                 # SPA router shell
│   ├── index.css               # Tailwind v4 design tokens & typography
│   └── main.tsx
├── tests/
│   └── api.test.ts             # Automated backend service & API security tests
├── firebase-blueprint.json     # Data model intermediate representation
├── firestore.rules             # Hardened Eight-Pillar Firestore Security Rules
├── security_spec.md            # Data invariants & adversarial payload specs
└── server.ts                   # Express server entry point (dev & prod)
```

## Security Safeguards
- **Enrollment-gated content**: Public syllabus outline lives in `/courses/{id}/lessons`, while protected lecture video URLs and notes live in `/courses/{id}/lessonContent` and are readable only by enrolled students, free previews, or administrators.
- **No client-trusted payments**: `/api/payments/create-order` recomputes discounts and GST server-side. `/api/payments/verify` checks the HMAC-SHA256 signature with `crypto.timingSafeEqual` before unlocking enrollment.
- **PII isolation**: `/users` and `/inquiries` prohibit public or cross-student reads and list queries.
- **Role escalation blocked**: Self-registration strictly forces `role: 'student'`; students cannot alter `role`, `uid`, `email`, or `createdAt`.
- **No hardcoded secrets**: All Razorpay and origin secrets are loaded strictly from `process.env`.

## REST API Surface
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health & payment gateway readiness booleans |
| `POST` | `/api/pricing/calculate` | Server-authoritative discount, GST & subunit calculation |
| `POST` | `/api/payments/create-order` | Authenticated Razorpay order creation (returns 503 if keys unset) |
| `POST` | `/api/payments/verify` | Timing-safe HMAC-SHA256 payment signature verification |
| `POST` | `/api/payments/webhook` | Raw-body HMAC-SHA256 Razorpay webhook verification |
| `GET` | `/api/auth/me` | Bearer token verification guard |
| `POST` | `/api/contact/validate` | Rate-limited contact form pre-validation |

> **Database Note**: Live persistence in this environment runs on **Firebase Firestore (Enterprise Edition)** with hardened security rules (`firestore.rules`). See `docs/DEPLOYMENT.md` for migrating or deploying to managed PostgreSQL with Drizzle/Prisma on Render + Vercel.
