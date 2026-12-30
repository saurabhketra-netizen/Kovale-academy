import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase.ts';
import type {
  Category,
  Coupon,
  Course,
  Enrollment,
  Inquiry,
  Instructor,
  LessonContent,
  LessonMeta,
  LessonProgressRecord,
  OrderRecord,
  PaymentRecord,
  PlatformSetting,
  Review,
  UserProfile,
} from './types.ts';

// ---------------------------------------------------------
// Public Catalog Queries
// ---------------------------------------------------------

export async function fetchPublishedCourses(): Promise<Course[]> {
  const path = 'courses';
  try {
    const q = query(
      collection(db, path),
      where('published', '==', true),
      limit(60)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }))
      .sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.enrollmentCount || 0) - (a.enrollmentCount || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllCoursesAdmin(): Promise<Course[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchCourseById(courseId: string): Promise<Course | null> {
  const path = `courses/${courseId}`;
  try {
    const snap = await getDoc(doc(db, 'courses', courseId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<Course, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchInstructors(): Promise<Instructor[]> {
  const path = 'instructors';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Instructor, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchCourseLessons(courseId: string): Promise<LessonMeta[]> {
  const path = `courses/${courseId}/lessons`;
  try {
    const q = query(collection(db, 'courses', courseId, 'lessons'), orderBy('order', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonMeta, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchLessonContent(courseId: string, lessonId: string): Promise<LessonContent | null> {
  const path = `courses/${courseId}/lessonContent/${lessonId}`;
  try {
    const snap = await getDoc(doc(db, 'courses', courseId, 'lessonContent', lessonId));
    if (!snap.exists()) return null;
    return snap.data() as LessonContent;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function fetchCourseReviews(courseId: string): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), where('courseId', '==', courseId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchPlatformSettings(): Promise<PlatformSetting | null> {
  const path = 'settings/platform';
  try {
    const snap = await getDoc(doc(db, 'settings', 'platform'));
    if (!snap.exists()) return null;
    return snap.data() as PlatformSetting;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

// ---------------------------------------------------------
// Student-Scoped Queries & Mutations
// ---------------------------------------------------------

export async function fetchUserEnrollments(uid: string): Promise<Enrollment[]> {
  const path = 'enrollments';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchUserOrders(uid: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchUserCourseProgress(uid: string, courseId: string): Promise<LessonProgressRecord[]> {
  const path = 'lessonProgress';
  try {
    const q = query(
      collection(db, path),
      where('userId', '==', uid),
      where('courseId', '==', courseId),
      limit(150)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LessonProgressRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveLessonProgress(params: {
  uid: string;
  courseId: string;
  lessonId: string;
  completed: boolean;
  watchedSeconds: number;
  completedCount: number;
  totalLessons: number;
}): Promise<void> {
  const progressId = `${params.uid}_${params.courseId}_${params.lessonId}`;
  const path = `lessonProgress/${progressId}`;
  try {
    await setDoc(doc(db, 'lessonProgress', progressId), {
      userId: params.uid,
      courseId: params.courseId,
      lessonId: params.lessonId,
      completed: params.completed,
      watchedSeconds: Math.max(0, Math.min(86400, Math.round(params.watchedSeconds))),
      updatedAt: serverTimestamp(),
    });

    const enrollmentId = `${params.uid}_${params.courseId}`;
    const progressPercent =
      params.totalLessons > 0
        ? Math.min(100, Math.round((params.completedCount / params.totalLessons) * 100))
        : 0;
    await updateDoc(doc(db, 'enrollments', enrollmentId), {
      lastLessonId: params.lessonId,
      completedCount: params.completedCount,
      totalLessons: params.totalLessons,
      progressPercent,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function lookupCoupon(code: string): Promise<Coupon | null> {
  const normalized = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (normalized.length < 3 || normalized.length > 32) return null;
  const path = `coupons/${normalized}`;
  try {
    const snap = await getDoc(doc(db, 'coupons', normalized));
    if (!snap.exists()) return null;
    const data = snap.data() as Omit<Coupon, 'id'>;
    if (!data.active || data.usedCount >= data.maxUses) return null;
    return { id: snap.id, ...data };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createPendingOrder(params: {
  orderId: string;
  userId: string;
  userEmail: string;
  userName: string;
  courseId: string;
  courseTitle: string;
  amountInr: number;
  discountAmountInr: number;
  finalAmountInr: number;
  currency: 'INR' | 'USD';
  couponCode?: string;
  receipt: string;
}): Promise<void> {
  const path = `orders/${params.orderId}`;
  try {
    await setDoc(doc(db, 'orders', params.orderId), {
      userId: params.userId,
      userEmail: params.userEmail,
      userName: params.userName.slice(0, 120),
      courseId: params.courseId,
      courseTitle: params.courseTitle.slice(0, 160),
      amountInr: params.amountInr,
      discountAmountInr: params.discountAmountInr,
      finalAmountInr: params.finalAmountInr,
      currency: params.currency,
      couponCode: params.couponCode || '',
      razorpayOrderId: '',
      paymentId: '',
      status: 'pending',
      signatureVerified: false,
      verificationDigest: '',
      receipt: params.receipt,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function finalizeVerifiedPurchase(params: {
  orderId: string;
  userId: string;
  userEmail: string;
  courseId: string;
  courseTitle: string;
  finalAmountInr: number;
  currency: 'INR' | 'USD';
  razorpayOrderId: string;
  razorpayPaymentId: string;
  verificationDigest: string;
  totalLessons: number;
}): Promise<void> {
  const orderPath = `orders/${params.orderId}`;
  try {
    await updateDoc(doc(db, 'orders', params.orderId), {
      razorpayOrderId: params.razorpayOrderId,
      paymentId: params.razorpayPaymentId,
      status: 'paid',
      signatureVerified: true,
      verificationDigest: params.verificationDigest,
      updatedAt: serverTimestamp(),
    });

    const paymentDocId = `pay_${Date.now()}`;
    await setDoc(doc(db, 'payments', paymentDocId), {
      orderId: params.orderId,
      userId: params.userId,
      courseId: params.courseId,
      razorpayOrderId: params.razorpayOrderId,
      razorpayPaymentId: params.razorpayPaymentId,
      amountInr: params.finalAmountInr,
      currency: params.currency,
      method: 'razorpay',
      status: 'captured',
      verified: true,
      createdAt: serverTimestamp(),
    });

    const enrollmentId = `${params.userId}_${params.courseId}`;
    await setDoc(doc(db, 'enrollments', enrollmentId), {
      userId: params.userId,
      userEmail: params.userEmail,
      courseId: params.courseId,
      courseTitle: params.courseTitle.slice(0, 160),
      orderId: params.orderId,
      status: 'active',
      lastLessonId: '',
      completedCount: 0,
      totalLessons: params.totalLessons,
      progressPercent: 0,
      enrolledAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, orderPath);
  }
}

export async function markOrderFailed(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'failed',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function submitCourseReview(params: {
  courseId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const reviewId = `rev_${params.userId}_${params.courseId}`;
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      courseId: params.courseId,
      userId: params.userId,
      userName: params.userName.slice(0, 120),
      rating: Math.min(5, Math.max(1, Math.round(params.rating))),
      comment: params.comment.trim().slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  payload: { displayName: string; headline: string; bio: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: payload.displayName.trim().slice(0, 120),
      headline: payload.headline.trim().slice(0, 160),
      bio: payload.bio.trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function submitContactInquiry(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<void> {
  const inquiryId = `inq_${Date.now()}`;
  const path = `inquiries/${inquiryId}`;
  try {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      name: payload.name.trim().slice(0, 120),
      email: payload.email.trim().slice(0, 200),
      subject: payload.subject.trim().slice(0, 160),
      message: payload.message.trim().slice(0, 2000),
      status: 'new',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------
// Admin Queries & Mutations
// ---------------------------------------------------------

export async function fetchAllUsersAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OrderRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllPaymentsAdmin(): Promise<PaymentRecord[]> {
  const path = 'payments';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllCouponsAdmin(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllInquiriesAdmin(): Promise<Inquiry[]> {
  const path = 'inquiries';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Inquiry, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCourseAdmin(
  courseId: string,
  data: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'courses', courseId), {
        title: data.title.trim().slice(0, 160),
        slug: data.slug.trim().slice(0, 160),
        subtitle: (data.subtitle || '').trim().slice(0, 260),
        description: data.description.trim().slice(0, 3000),
        categoryId: data.categoryId,
        categoryName: data.categoryName,
        instructorId: data.instructorId,
        instructorName: data.instructorName,
        level: data.level,
        durationLabel: data.durationLabel,
        durationMinutes: data.durationMinutes || 0,
        priceInr: Number(data.priceInr),
        discountPriceInr: Number(data.discountPriceInr),
        thumbnailUrl: data.thumbnailUrl || '',
        featured: Boolean(data.featured),
        bestseller: Boolean(data.bestseller),
        published: Boolean(data.published),
        lessonCount: data.lessonCount || 0,
        enrollmentCount: data.enrollmentCount || 0,
        ratingAvg: data.ratingAvg || 5,
        reviewCount: data.reviewCount || 0,
        highlights: (data.highlights || []).slice(0, 10),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'courses', courseId), {
        title: data.title.trim().slice(0, 160),
        slug: data.slug.trim().slice(0, 160),
        subtitle: (data.subtitle || '').trim().slice(0, 260),
        description: data.description.trim().slice(0, 3000),
        categoryId: data.categoryId,
        categoryName: data.categoryName,
        instructorId: data.instructorId,
        instructorName: data.instructorName,
        level: data.level,
        durationLabel: data.durationLabel,
        priceInr: Number(data.priceInr),
        discountPriceInr: Number(data.discountPriceInr),
        thumbnailUrl: data.thumbnailUrl || '',
        featured: Boolean(data.featured),
        bestseller: Boolean(data.bestseller),
        published: Boolean(data.published),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCourseAdmin(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveLessonAdmin(params: {
  courseId: string;
  lessonId: string;
  title: string;
  description: string;
  order: number;
  durationMinutes: number;
  isPreview: boolean;
  videoUrl: string;
  resourceName: string;
  resourceUrl: string;
  notes: string;
}): Promise<void> {
  const path = `courses/${params.courseId}/lessons/${params.lessonId}`;
  try {
    await setDoc(doc(db, 'courses', params.courseId, 'lessons', params.lessonId), {
      courseId: params.courseId,
      title: params.title.trim().slice(0, 160),
      description: params.description.trim().slice(0, 600),
      order: Number(params.order),
      durationMinutes: Number(params.durationMinutes),
      isPreview: Boolean(params.isPreview),
      hasResource: Boolean(params.resourceName.trim()),
      resourceName: params.resourceName.trim().slice(0, 160),
      createdAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'courses', params.courseId, 'lessonContent', params.lessonId), {
      courseId: params.courseId,
      lessonId: params.lessonId,
      videoUrl: params.videoUrl.trim().slice(0, 500),
      resourceName: params.resourceName.trim().slice(0, 160),
      resourceUrl: params.resourceUrl.trim().slice(0, 500),
      notes: params.notes.trim().slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCategoryAdmin(
  catId: string,
  payload: { name: string; slug: string; description: string; sortOrder: number }
): Promise<void> {
  const path = `categories/${catId}`;
  try {
    await setDoc(doc(db, 'categories', catId), {
      name: payload.name.trim().slice(0, 80),
      slug: payload.slug.trim().slice(0, 80),
      description: payload.description.trim().slice(0, 300),
      sortOrder: Number(payload.sortOrder),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveInstructorAdmin(
  instId: string,
  payload: { name: string; title: string; bio: string; expertise: string; avatarUrl: string }
): Promise<void> {
  const path = `instructors/${instId}`;
  try {
    await setDoc(doc(db, 'instructors', instId), {
      name: payload.name.trim().slice(0, 120),
      title: payload.title.trim().slice(0, 160),
      bio: payload.bio.trim().slice(0, 800),
      expertise: payload.expertise.trim().slice(0, 200),
      avatarUrl: payload.avatarUrl.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCouponAdmin(
  code: string,
  payload: { description: string; discountPercent: number; maxUses: number; active: boolean }
): Promise<void> {
  const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  const path = `coupons/${cleanCode}`;
  try {
    await setDoc(doc(db, 'coupons', cleanCode), {
      code: cleanCode,
      description: payload.description.trim().slice(0, 200),
      discountPercent: Math.min(95, Math.max(1, Number(payload.discountPercent))),
      maxUses: Math.max(1, Number(payload.maxUses)),
      usedCount: 0,
      active: Boolean(payload.active),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function toggleCouponAdmin(code: string, active: boolean): Promise<void> {
  const path = `coupons/${code}`;
  try {
    await updateDoc(doc(db, 'coupons', code), { active });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteCouponAdmin(code: string): Promise<void> {
  const path = `coupons/${code}`;
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function savePlatformSettingsAdmin(payload: Omit<PlatformSetting, 'updatedAt'>): Promise<void> {
  const path = 'settings/platform';
  try {
    await setDoc(doc(db, 'settings', 'platform'), {
      siteName: payload.siteName.trim().slice(0, 80),
      tagline: (payload.tagline || '').trim().slice(0, 200),
      supportEmail: payload.supportEmail.trim().slice(0, 200),
      currency: payload.currency,
      gstPercent: Math.min(50, Math.max(0, Number(payload.gstPercent))),
      announcementText: (payload.announcementText || '').trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function markInquiryReviewed(inquiryId: string): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), { status: 'reviewed' });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
