# Kovale Academy — Deployment & Configuration Guide

## 1. Environment Variables
Configure these variables in your hosting platform (never commit real secrets):

```env
# Runtime
NODE_ENV=production
PORT=3000
APP_URL=https://your-domain.com
CORS_ALLOWED_ORIGINS=https://your-frontend.vercel.app

# Razorpay (Start with Test Mode keys from dashboard.razorpay.com)
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_secret_here
RAZORPAY_WEBHOOK_SECRET=your_webhook_secret_here
```

## 2. Enabling Live Razorpay Test Mode
1. Sign in to the [Razorpay Dashboard](https://dashboard.razorpay.com/) and switch to **Test Mode**.
2. Generate API keys under **Settings → API Keys** and store `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in your environment secrets.
3. Configure a webhook pointing to `https://<your-backend-host>/api/payments/webhook` for `payment.captured` and `payment.failed` events.
4. Set `RAZORPAY_WEBHOOK_SECRET` to match the webhook secret you entered.

## 3. Enabling Email/Password Login in Firebase
Google Sign-In is active out of the box. To also allow Email/Password registration and password reset:
1. Open the Firebase Console for your project.
2. Go to **Authentication → Sign-in method**.
3. Enable **Email/Password** and click **Save**.

## 4. Production Build & Start
```bash
npm run build   # Builds Vite client into dist/ and bundles Express server to dist/server.js
npm start       # Serves API + static frontend on PORT
```

## 5. Deploying Separately (Vercel + Render)
- **Frontend (Vercel)**: Connect the repository, set build command `npx vite build`, output directory `dist`, and configure your API reverse proxy or base URL.
- **Backend (Render)**: Create a Web Service running `npm install && npm run build` and start command `npm start`. Add all environment variables from Section 1 and ensure `CORS_ALLOWED_ORIGINS` lists your exact Vercel origin (no trailing slash).
- **HTTPS & Security**: Both Vercel and Render terminate TLS automatically. Ensure `trust proxy` remains enabled (`app.set('trust proxy', 1)` in `server.ts`) so rate limiting uses accurate client IPs.

## 6. Running Automated API Tests
```bash
npm run test:api
```
Verifies authoritative pricing math, Razorpay HMAC-SHA256 signature verification, tampered signature rejection, webhook verification, and Bearer token guards.

## 7. Troubleshooting
- **503 PAYMENT_GATEWAY_NOT_CONFIGURED**: `RAZORPAY_KEY_ID` or `RAZORPAY_KEY_SECRET` is missing or still set to a placeholder.
- **403 CORS_FORBIDDEN**: Add the exact requesting origin (`https://...`) to `CORS_ALLOWED_ORIGINS`.
- **401 UNAUTHORIZED**: Ensure protected API calls include `Authorization: Bearer <firebase-id-token>`.
- **Email/Password `operation-not-allowed`**: Enable the Email/Password provider in Firebase Authentication Console.
