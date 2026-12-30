import { z } from 'zod';

export const createPaymentOrderSchema = z.object({
  courseId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_\-]+$/),
  courseTitle: z.string().min(2).max(160),
  baseAmountInr: z.number().finite().min(0).max(500000),
  discountPercent: z.number().finite().min(0).max(95).optional().default(0),
  gstPercent: z.number().finite().min(0).max(50).optional().default(0),
  couponCode: z.string().max(32).optional(),
  currency: z.enum(['INR', 'USD']).optional().default('INR'),
  receipt: z.string().min(3).max(40).regex(/^[a-zA-Z0-9_\-]+$/),
});

export const verifyPaymentSchema = z.object({
  orderId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_\-]+$/),
  courseId: z.string().min(1).max(128).regex(/^[a-zA-Z0-9_\-]+$/),
  razorpay_order_id: z.string().min(6).max(128),
  razorpay_payment_id: z.string().min(6).max(128),
  razorpay_signature: z.string().min(32).max(256),
});

export const calculatePriceSchema = z.object({
  baseAmountInr: z.number().finite().min(0).max(500000),
  discountPercent: z.number().finite().min(0).max(95).default(0),
  gstPercent: z.number().finite().min(0).max(50).default(18),
});

export const courseCreateSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().min(10).max(3000),
  categoryId: z.string().min(1).max(128),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']),
  priceInr: z.number().finite().min(0).max(500000),
  discountPriceInr: z.number().finite().min(0).max(500000),
});

export const contactInquirySchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().max(200),
  subject: z.string().min(2).max(160),
  message: z.string().min(10).max(2000),
});
