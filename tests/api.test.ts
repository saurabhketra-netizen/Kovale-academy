import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { describe, it } from 'node:test';
import { calculateAuthoritativePrice } from '../server/services/couponService.ts';
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../server/services/paymentService.ts';
import {
  createPaymentOrderSchema,
  verifyPaymentSchema,
} from '../server/validators/schemas.ts';

describe('Authoritative Pricing & Coupon Calculation', () => {
  it('computes discount, GST, and payment subunits accurately', () => {
    const result = calculateAuthoritativePrice(4000, 20, 18);
    assert.equal(result.baseAmountInr, 4000);
    assert.equal(result.discountAmountInr, 800);
    assert.equal(result.subtotalInr, 3200);
    assert.equal(result.gstAmountInr, 576);
    assert.equal(result.finalAmountInr, 3776);
    assert.equal(result.amountSubunits, 377600);
  });

  it('clamps discount percentage to safe bounds', () => {
    const result = calculateAuthoritativePrice(5000, 150, 0);
    assert.equal(result.discountPercent, 95);
    assert.equal(result.finalAmountInr, 250);
  });
});

describe('Razorpay Payment Signature Verification', () => {
  const testSecret = 'unit_test_secret_not_real';
  const orderId = 'order_test_123456';
  const paymentId = 'pay_test_789012';

  it('accepts a valid HMAC-SHA256 payment signature', () => {
    const sig = crypto
      .createHmac('sha256', testSecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const res = verifyRazorpayPaymentSignature(orderId, paymentId, sig, testSecret);
    assert.equal(res.verified, true);
    assert.equal(res.verificationDigest.length, 64);
  });

  it('rejects a tampered payment signature', () => {
    const badSig = crypto
      .createHmac('sha256', 'wrong_secret')
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const res = verifyRazorpayPaymentSignature(orderId, paymentId, badSig, testSecret);
    assert.equal(res.verified, false);
  });
});

describe('Razorpay Webhook Signature Verification', () => {
  const webhookSecret = 'unit_test_webhook_secret';
  const payload = Buffer.from(JSON.stringify({ event: 'payment.captured', id: 'evt_1' }), 'utf8');

  it('accepts a matching raw-body webhook signature', () => {
    const sig = crypto.createHmac('sha256', webhookSecret).update(payload).digest('hex');
    assert.equal(verifyRazorpayWebhookSignature(payload, sig, webhookSecret), true);
  });

  it('rejects missing or tampered webhook signatures', () => {
    assert.equal(verifyRazorpayWebhookSignature(payload, undefined, webhookSecret), false);
    assert.equal(verifyRazorpayWebhookSignature(payload, 'deadbeef', webhookSecret), false);
  });
});

describe('Zod Input Validation Guards', () => {
  it('rejects invalid course IDs and negative amounts', () => {
    const bad = createPaymentOrderSchema.safeParse({
      courseId: '../admin',
      courseTitle: 'Test Course',
      baseAmountInr: -50,
      receipt: 'rcpt_1',
    });
    assert.equal(bad.success, false);
  });

  it('rejects short/malformed verification signatures', () => {
    const bad = verifyPaymentSchema.safeParse({
      orderId: 'ord_1',
      courseId: 'course-1',
      razorpay_order_id: 'order_123456',
      razorpay_payment_id: 'pay_123456',
      razorpay_signature: 'short',
    });
    assert.equal(bad.success, false);
  });
});
