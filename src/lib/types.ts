import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'student' | 'instructor' | 'admin';
export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type OrderStatus = 'pending' | 'paid' | 'failed' | 'refunded';
export type PaymentStatus = 'captured' | 'pending' | 'failed' | 'refunded';
export type CurrencyCode = 'INR' | 'USD';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  bio?: string;
  headline?: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  sortOrder: number;
  createdAt?: Timestamp | Date;
}

export interface Instructor {
  id: string;
  name: string;
  title: string;
  bio: string;
  avatarUrl?: string;
  expertise?: string;
  createdAt?: Timestamp | Date;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  description: string;
  categoryId: string;
  categoryName: string;
  instructorId: string;
  instructorName: string;
  level: CourseLevel;
  durationLabel: string;
  durationMinutes?: number;
  priceInr: number;
  discountPriceInr: number;
  thumbnailUrl?: string;
  featured?: boolean;
  bestseller?: boolean;
  published: boolean;
  lessonCount?: number;
  enrollmentCount?: number;
  ratingAvg?: number;
  reviewCount?: number;
  highlights?: string[];
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface LessonMeta {
  id: string;
  courseId: string;
  title: string;
  description?: string;
  order: number;
  durationMinutes: number;
  isPreview: boolean;
  hasResource: boolean;
  resourceName?: string;
  createdAt?: Timestamp | Date;
}

export interface LessonContent {
  courseId: string;
  lessonId: string;
  videoUrl: string;
  resourceName?: string;
  resourceUrl?: string;
  notes?: string;
  updatedAt?: Timestamp | Date;
}

export interface Enrollment {
  id: string;
  userId: string;
  userEmail?: string;
  courseId: string;
  courseTitle: string;
  orderId: string;
  status: 'active' | 'revoked';
  lastLessonId?: string;
  completedCount?: number;
  totalLessons?: number;
  progressPercent?: number;
  enrolledAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface OrderRecord {
  id: string;
  userId: string;
  userEmail: string;
  userName?: string;
  courseId: string;
  courseTitle: string;
  amountInr: number;
  discountAmountInr: number;
  finalAmountInr: number;
  currency: CurrencyCode;
  couponCode?: string;
  razorpayOrderId?: string;
  paymentId?: string;
  status: OrderStatus;
  signatureVerified: boolean;
  verificationDigest?: string;
  receipt?: string;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  userId: string;
  courseId: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  amountInr: number;
  currency: CurrencyCode;
  method?: string;
  status: PaymentStatus;
  verified: boolean;
  createdAt?: Timestamp | Date;
}

export interface LessonProgressRecord {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
  watchedSeconds: number;
  updatedAt?: Timestamp | Date;
}

export interface Coupon {
  id: string;
  code: string;
  description?: string;
  discountPercent: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  expiresAt?: Timestamp | Date;
  createdAt?: Timestamp | Date;
}

export interface Review {
  id: string;
  courseId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp | Date;
}

export interface PlatformSetting {
  siteName: string;
  tagline?: string;
  supportEmail: string;
  currency: CurrencyCode;
  gstPercent: number;
  announcementText?: string;
  updatedAt?: Timestamp | Date;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed';
  createdAt?: Timestamp | Date;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'courses'; category?: string; query?: string }
  | { page: 'course-detail'; courseId: string }
  | { page: 'learn'; courseId: string; lessonId?: string }
  | { page: 'pricing' }
  | { page: 'about' }
  | { page: 'contact' }
  | { page: 'auth'; mode: 'login' | 'register' | 'reset' }
  | { page: 'dashboard'; tab?: 'overview' | 'courses' | 'payments' | 'profile' }
  | { page: 'admin'; tab?: 'analytics' | 'courses' | 'categories' | 'instructors' | 'students' | 'orders' | 'coupons' | 'inquiries' | 'settings' };
