import express, { type Request, type Response, type NextFunction } from 'express';
import { isRazorpayConfigured, isWebhookConfigured, env } from '../config/env.ts';
import { contactLimiter, paymentLimiter } from '../middleware/security.ts';
import { HttpError, requireBearerToken } from '../middleware/errorHandler.ts';
import {
  calculatePriceSchema,
  createPaymentOrderSchema,
  verifyPaymentSchema,
} from '../validators/schemas.ts';
import { calculateAuthoritativePrice } from '../services/couponService.ts';
import {
  createRazorpayOrder,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../services/paymentService.ts';

export const apiRouter = express.Router();

// Health & gateway readiness (non-sensitive booleans only)
apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'kovale-academy-api',
    timestamp: new Date().toISOString(),
    paymentGateway: {
      configured: isRazorpayConfigured(),
      webhookConfigured: isWebhookConfigured(),
      mode: isRazorpayConfigured()
        ? env.razorpayKeyId.startsWith('rzp_live_')
          ? 'live'
          : 'test'
        : 'unconfigured',
    },
  });
});

// Public pricing calculator endpoint (server-authoritative integer math)
apiRouter.post('/pricing/calculate', (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = calculatePriceSchema.parse(req.body);
    const breakdown = calculateAuthoritativePrice(
      parsed.baseAmountInr,
      parsed.discountPercent,
      parsed.gstPercent
    );
    res.json(breakdown);
  } catch (err) {
    next(err);
  }
});

// Razorpay: Create Order (protected by Bearer token + rate limit + Zod validation)
apiRouter.post(
  '/payments/create-order',
  paymentLimiter,
  requireBearerToken,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = createPaymentOrderSchema.parse(req.body);
      const breakdown = calculateAuthoritativePrice(
        parsed.baseAmountInr,
        parsed.discountPercent,
        parsed.gstPercent
      );

      const gatewayOrder = await createRazorpayOrder({
        amountSubunits: breakdown.amountSubunits,
        currency: parsed.currency,
        receipt: parsed.receipt,
        notes: {
          courseId: parsed.courseId,
          courseTitle: parsed.courseTitle.slice(0, 80),
          couponCode: parsed.couponCode || 'NONE',
        },
      });

      res.status(201).json({
        order: gatewayOrder,
        pricing: breakdown,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Razorpay: Verify Payment Signature on the server (never trust client success alone)
apiRouter.post(
  '/payments/verify',
  paymentLimiter,
  requireBearerToken,
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = verifyPaymentSchema.parse(req.body);
      const result = verifyRazorpayPaymentSignature(
        parsed.razorpay_order_id,
        parsed.razorpay_payment_id,
        parsed.razorpay_signature
      );

      if (!result.verified) {
        throw new HttpError(
          400,
          'Payment signature verification failed. Order cannot be marked paid.',
          'INVALID_PAYMENT_SIGNATURE'
        );
      }

      res.json({
        verified: true,
        orderId: parsed.orderId,
        courseId: parsed.courseId,
        razorpayOrderId: parsed.razorpay_order_id,
        razorpayPaymentId: parsed.razorpay_payment_id,
        verificationDigest: result.verificationDigest,
        verifiedAt: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  }
);

// Razorpay: Secure Webhook endpoint (uses raw body captured in server.ts)
apiRouter.post(
  '/payments/webhook',
  paymentLimiter,
  (req: Request & { rawBody?: Buffer }, res: Response, next: NextFunction) => {
    try {
      const signature = req.header('x-razorpay-signature');
      const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}), 'utf8');
      const valid = verifyRazorpayWebhookSignature(rawBody, signature);

      if (!valid) {
        throw new HttpError(401, 'Invalid webhook signature.', 'INVALID_WEBHOOK_SIGNATURE');
      }

      const event = req.body as {
        event?: string;
        payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string } } };
      };

      res.json({
        received: true,
        event: event?.event || 'unknown',
        paymentId: event?.payload?.payment?.entity?.id || null,
        razorpayOrderId: event?.payload?.payment?.entity?.order_id || null,
        status: event?.payload?.payment?.entity?.status || null,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Protected REST contract guard endpoints verifying Bearer token auth
// (Live CRUD executes directly against authenticated Firestore Enterprise with hardened Security Rules.)
apiRouter.get('/auth/me', requireBearerToken, (_req: Request, res: Response) => {
  res.json({
    authenticated: true,
    provider: 'firebase-auth',
    note: 'Identity and session lifecycle are enforced by Firebase Authentication and Firestore Security Rules.',
  });
});

apiRouter.post('/orders', paymentLimiter, requireBearerToken, (_req: Request, res: Response) => {
  res.status(400).json({
    error: 'Use /api/payments/create-order to initialize a verified payment order.',
    code: 'USE_PAYMENT_ORDER_ENDPOINT',
  });
});

apiRouter.get('/admin/dashboard', requireBearerToken, (_req: Request, res: Response) => {
  res.status(403).json({
    error: 'Admin analytics are enforced directly via verified RBAC rules in Firestore.',
    code: 'RBAC_CLIENT_QUERY',
  });
});

apiRouter.get('/student/dashboard', requireBearerToken, (_req: Request, res: Response) => {
  res.status(400).json({
    error: 'Student dashboard data is served through authenticated Firestore queries scoped to the signed-in user.',
    code: 'SCOPED_CLIENT_QUERY',
  });
});

apiRouter.post('/contact/validate', contactLimiter, (req: Request, res: Response, next: NextFunction) => {
  try {
    const name = String(req.body?.name || '').trim();
    const email = String(req.body?.email || '').trim();
    if (name.length < 2 || !email.includes('@')) {
      throw new HttpError(400, 'Please provide a valid name and email address.', 'VALIDATION_ERROR');
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// Unknown API route handler
apiRouter.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.', code: 'NOT_FOUND' });
});
