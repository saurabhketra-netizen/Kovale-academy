import crypto from 'node:crypto';
import { env, isRazorpayConfigured, isWebhookConfigured } from '../config/env.ts';
import { HttpError } from '../middleware/errorHandler.ts';

export interface RazorpayOrderResult {
  razorpayOrderId: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
  keyId: string;
  mode: 'live' | 'test';
}

export async function createRazorpayOrder(params: {
  amountSubunits: number;
  currency: 'INR' | 'USD';
  receipt: string;
  notes: Record<string, string>;
}): Promise<RazorpayOrderResult> {
  if (!isRazorpayConfigured()) {
    throw new HttpError(
      503,
      'Razorpay API credentials are not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings -> Secrets to enable live test-mode checkout.',
      'PAYMENT_GATEWAY_NOT_CONFIGURED'
    );
  }

  if (params.amountSubunits < 100) {
    throw new HttpError(400, 'Minimum payable order amount is 1.00 unit.', 'INVALID_AMOUNT');
  }

  const credentials = Buffer.from(`${env.razorpayKeyId}:${env.razorpayKeySecret}`).toString('base64');

  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${credentials}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountSubunits,
      currency: params.currency,
      receipt: params.receipt,
      notes: params.notes,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error('Razorpay order creation failed:', response.status, errText);
    throw new HttpError(
      502,
      'Payment gateway rejected the order creation request. Verify your Razorpay test-mode keys.',
      'RAZORPAY_UPSTREAM_ERROR'
    );
  }

  const data = (await response.json()) as {
    id: string;
    amount: number;
    currency: string;
    receipt: string;
    status: string;
  };

  return {
    razorpayOrderId: data.id,
    amount: data.amount,
    currency: data.currency,
    receipt: data.receipt,
    status: data.status,
    keyId: env.razorpayKeyId,
    mode: env.razorpayKeyId.startsWith('rzp_live_') ? 'live' : 'test',
  };
}

export function verifyRazorpayPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  secretOverride?: string
): { verified: boolean; verificationDigest: string } {
  const secret = secretOverride ?? env.razorpayKeySecret;
  if (!secret || secret.includes('your_razorpay_key_secret')) {
    throw new HttpError(
      503,
      'Payment verification secret is not configured on the server.',
      'PAYMENT_GATEWAY_NOT_CONFIGURED'
    );
  }

  const payload = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(razorpaySignature.trim(), 'utf8');

  const verified =
    expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);

  const verificationDigest = crypto
    .createHash('sha256')
    .update(`${payload}:${expected}`)
    .digest('hex');

  return { verified, verificationDigest };
}

export function verifyRazorpayWebhookSignature(
  rawBody: Buffer,
  signatureHeader: string | undefined,
  secretOverride?: string
): boolean {
  const secret = secretOverride ?? env.razorpayWebhookSecret;
  if (!secretOverride && !isWebhookConfigured()) {
    throw new HttpError(
      503,
      'Razorpay webhook secret is not configured on the server.',
      'WEBHOOK_SECRET_NOT_CONFIGURED'
    );
  }
  if (!signatureHeader || !rawBody || rawBody.length === 0) {
    return false;
  }

  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(signatureHeader.trim(), 'utf8');

  return (
    expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf)
  );
}
