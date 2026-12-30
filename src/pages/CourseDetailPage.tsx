import {
  ArrowLeft,
  Check,
  FileText,
  Lock,
  PlayCircle,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { MediaCover } from '../components/MediaCover.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import {
  createPendingOrder,
  fetchCourseById,
  fetchCourseLessons,
  fetchCourseReviews,
  fetchLessonContent,
  finalizeVerifiedPurchase,
  lookupCoupon,
  markOrderFailed,
  submitCourseReview,
} from '../lib/firestoreApi.ts';
import { formatCurrency, formatDate, formatDiscountPercent } from '../lib/format.ts';
import type {
  AppRoute,
  Coupon,
  Course,
  Enrollment,
  LessonContent,
  LessonMeta,
  Review,
} from '../lib/types.ts';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
  }
}

interface CourseDetailPageProps {
  courseId: string;
  enrollments: Enrollment[];
  gstPercent: number;
  onNavigate: (next: AppRoute) => void;
  onEnrollmentUpdated: () => Promise<void>;
}

export function CourseDetailPage({
  courseId,
  enrollments,
  gstPercent,
  onNavigate,
  onEnrollmentUpdated,
}: CourseDetailPageProps) {
  const { user, profile, getIdToken } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<LessonMeta[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Preview state
  const [previewLesson, setPreviewLesson] = useState<LessonMeta | null>(null);
  const [previewContent, setPreviewContent] = useState<LessonContent | null>(null);

  // Checkout state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponMessage, setCouponMessage] = useState('');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [checkoutSuccess, setCheckoutSuccess] = useState('');
  const [gatewayStatus, setGatewayStatus] = useState<{ configured: boolean; mode: string } | null>(null);

  // Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');

  const activeEnrollment = enrollments.find(
    (e) => e.courseId === courseId && e.status === 'active'
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      fetchCourseById(courseId),
      fetchCourseLessons(courseId),
      fetchCourseReviews(courseId),
      fetch('/api/health').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ])
      .then(([c, l, r, health]) => {
        if (!active) return;
        if (!c) {
          setError('Course not found or no longer published.');
        } else {
          setCourse(c);
          setLessons(l);
          setReviews(r);
        }
        if (health?.paymentGateway) {
          setGatewayStatus({
            configured: Boolean(health.paymentGateway.configured),
            mode: String(health.paymentGateway.mode || 'unconfigured'),
          });
        }
      })
      .catch(() => {
        if (active) setError('Unable to load course details right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId]);

  const handleOpenPreview = async (lesson: LessonMeta) => {
    if (!lesson.isPreview && !activeEnrollment) return;
    setPreviewLesson(lesson);
    setPreviewContent(null);
    try {
      const content = await fetchLessonContent(courseId, lesson.id);
      setPreviewContent(content);
    } catch {
      setCheckoutError('Unable to load preview lecture.');
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponMessage('');
    if (!user) {
      setCouponMessage('Sign in first to validate a coupon code.');
      return;
    }
    const clean = couponInput.trim().toUpperCase();
    if (!clean) return;
    try {
      const found = await lookupCoupon(clean);
      if (!found) {
        setAppliedCoupon(null);
        setCouponMessage('Coupon code is invalid, inactive, or exhausted.');
      } else {
        setAppliedCoupon(found);
        setCouponMessage(`Applied ${found.code} (${found.discountPercent}% off).`);
      }
    } catch {
      setCouponMessage('Could not validate coupon right now.');
    }
  };

  const basePrice = course?.discountPriceInr ?? 0;
  const couponPct = appliedCoupon?.discountPercent ?? 0;
  const discountAmount = Math.round((basePrice * couponPct) / 100);
  const subtotal = Math.max(0, basePrice - discountAmount);
  const gstAmount = Math.round((subtotal * gstPercent) / 100);
  const finalTotal = subtotal + gstAmount;

  const handlePurchase = async () => {
    if (!course) return;
    setCheckoutError('');
    setCheckoutSuccess('');

    if (!user) {
      onNavigate({ page: 'auth', mode: 'login' });
      return;
    }

    if (!user.emailVerified) {
      setCheckoutError('Please verify your email address before completing a course purchase.');
      return;
    }

    setCheckoutBusy(true);
    const orderId = `ord_${Date.now()}`;
    const receipt = `rcpt_${Date.now().toString(36)}`;

    try {
      const idToken = await getIdToken();
      if (!idToken) throw new Error('Could not obtain authentication token.');

      // 1. Call server-side payment order creation (never trusts client total)
      const apiRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          courseId: course.id,
          courseTitle: course.title,
          baseAmountInr: course.discountPriceInr,
          discountPercent: couponPct,
          gstPercent,
          couponCode: appliedCoupon?.code || '',
          currency: 'INR',
          receipt,
        }),
      });

      const payload = (await apiRes.json()) as {
        error?: string;
        code?: string;
        order?: { razorpayOrderId: string; amount: number; currency: string; keyId: string; mode: string };
        pricing?: { discountAmountInr: number; finalAmountInr: number };
      };

      if (!apiRes.ok || !payload.order || !payload.pricing) {
        setCheckoutError(
          payload.error ||
            'Payment gateway is not ready. Configure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings -> Secrets.'
        );
        return;
      }

      // 2. Persist pending order in Firestore
      await createPendingOrder({
        orderId,
        userId: user.uid,
        userEmail: user.email || '',
        userName: profile?.displayName || user.displayName || 'Student',
        courseId: course.id,
        courseTitle: course.title,
        amountInr: course.discountPriceInr,
        discountAmountInr: payload.pricing.discountAmountInr,
        finalAmountInr: payload.pricing.finalAmountInr,
        currency: 'INR',
        couponCode: appliedCoupon?.code || '',
        receipt,
      });

      // 3. Launch Razorpay Checkout modal
      if (!window.Razorpay) {
        await markOrderFailed(orderId);
        setCheckoutError('Razorpay Checkout script failed to load. Please refresh and try again.');
        return;
      }

      const rzp = new window.Razorpay({
        key: payload.order.keyId,
        amount: payload.order.amount,
        currency: payload.order.currency,
        name: 'Kovale Academy',
        description: course.title.slice(0, 80),
        order_id: payload.order.razorpayOrderId,
        prefill: {
          name: profile?.displayName || user.displayName || '',
          email: user.email || '',
        },
        theme: { color: '#1E3A8A' },
        modal: {
          ondismiss: async () => {
            await markOrderFailed(orderId).catch(() => {});
            setCheckoutError('Checkout was cancelled before payment completed.');
          },
        },
        handler: async (resp: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/payments/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${idToken}`,
              },
              body: JSON.stringify({
                orderId,
                courseId: course.id,
                razorpay_order_id: resp.razorpay_order_id,
                razorpay_payment_id: resp.razorpay_payment_id,
                razorpay_signature: resp.razorpay_signature,
              }),
            });
            const verifyData = (await verifyRes.json()) as {
              verified?: boolean;
              verificationDigest?: string;
              error?: string;
            };

            if (!verifyRes.ok || !verifyData.verified || !verifyData.verificationDigest) {
              await markOrderFailed(orderId).catch(() => {});
              setCheckoutError(
                verifyData.error || 'Server-side payment signature verification failed.'
              );
              return;
            }

            await finalizeVerifiedPurchase({
              orderId,
              userId: user.uid,
              userEmail: user.email || '',
              courseId: course.id,
              courseTitle: course.title,
              finalAmountInr: payload.pricing!.finalAmountInr,
              currency: 'INR',
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              verificationDigest: verifyData.verificationDigest,
              totalLessons: lessons.length,
            });

            await onEnrollmentUpdated();
            setCheckoutSuccess('Payment verified and enrollment unlocked. You can now start learning.');
          } catch {
            setCheckoutError('Verification succeeded at gateway, but enrollment sync encountered an error. Contact support with your order ID.');
          }
        },
      });

      rzp.on('payment.failed', async () => {
        await markOrderFailed(orderId).catch(() => {});
        setCheckoutError('Payment failed at the gateway. Your card was not charged.');
      });

      rzp.open();
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to initialize checkout.');
    } finally {
      setCheckoutBusy(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !activeEnrollment) return;
    setReviewBusy(true);
    setReviewMessage('');
    try {
      await submitCourseReview({
        courseId,
        userId: user.uid,
        userName: profile?.displayName || user.displayName || 'Student',
        rating,
        comment,
      });
      const updated = await fetchCourseReviews(courseId);
      setReviews(updated);
      setComment('');
      setReviewMessage('Thank you — your review has been published.');
    } catch {
      setReviewMessage('Could not submit review. Ensure you are actively enrolled.');
    } finally {
      setReviewBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-6 py-16">
        <div className="h-8 w-64 bg-slate-200 rounded animate-pulse mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 h-80 bg-slate-200 rounded-xl animate-pulse" />
          <div className="h-80 bg-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="max-w-[1200px] mx-auto px-6 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Course unavailable</h1>
        <p className="text-sm text-slate-600">{error || 'This course could not be loaded.'}</p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'courses' })}
          className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
        >
          Back to catalog
        </button>
      </div>
    );
  }

  const discountPct = formatDiscountPercent(course.priceInr, course.discountPriceInr);
  const totalMins = lessons.reduce((acc, l) => acc + (l.durationMinutes || 0), 0);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 space-y-12">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'courses' })}
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#0F172A]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to courses
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left column: overview, curriculum, reviews */}
        <div className="lg:col-span-8 space-y-10">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
              <span>{course.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>{course.level}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums font-mono">{course.durationLabel}</span>
              <span aria-hidden="true">·</span>
              <span>Instructor: {course.instructorName}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F172A] leading-tight">
              {course.title}
            </h1>

            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              {course.description}
            </p>
          </div>

          {course.highlights && course.highlights.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-semibold text-[#0F172A]">What you will learn</h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                {course.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Curriculum Syllabus */}
          <div className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-slate-200 pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Curriculum</h2>
              <span className="text-xs text-slate-500 tabular-nums font-mono">
                {lessons.length} lessons · {totalMins}m total
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
              {lessons.map((lesson) => {
                const canOpen = lesson.isPreview || Boolean(activeEnrollment);
                return (
                  <div
                    key={lesson.id}
                    className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {canOpen ? (
                        <PlayCircle className="w-5 h-5 text-[#1E3A8A] shrink-0 mt-0.5" />
                      ) : (
                        <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                      )}
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#0F172A]">
                          {lesson.order}. {lesson.title}
                        </div>
                        {lesson.description && (
                          <div className="text-xs text-slate-500 mt-0.5">{lesson.description}</div>
                        )}
                        <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                          <span className="tabular-nums font-mono">{lesson.durationMinutes}m</span>
                          {lesson.isPreview && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#1E3A8A] font-medium">Free preview</span>
                            </>
                          )}
                          {lesson.hasResource && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1">
                                <FileText className="w-3 h-3" />
                                Resource
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {activeEnrollment ? (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: 'learn', courseId: course.id, lessonId: lesson.id })
                        }
                        className="px-3 py-1.5 text-xs font-medium text-[#1E3A8A] border border-slate-300 rounded-lg hover:bg-white whitespace-nowrap shrink-0"
                      >
                        Open lesson
                      </button>
                    ) : lesson.isPreview ? (
                      <button
                        type="button"
                        onClick={() => handleOpenPreview(lesson)}
                        className="px-3 py-1.5 text-xs font-medium text-[#1E3A8A] border border-slate-300 rounded-lg hover:bg-white whitespace-nowrap shrink-0"
                      >
                        Watch preview
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">Enrolled only</span>
                    )}
                  </div>
                );
              })}
              {lessons.length === 0 && (
                <div className="p-6 text-sm text-slate-500">Curriculum modules will appear here shortly.</div>
              )}
            </div>
          </div>

          {/* Preview Player */}
          {previewLesson && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-[#1E3A8A] font-medium">Free preview lecture</div>
                  <h3 className="text-base font-semibold text-[#0F172A] mt-0.5">{previewLesson.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewLesson(null);
                    setPreviewContent(null);
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900"
                >
                  Close
                </button>
              </div>
              {previewContent?.videoUrl ? (
                <video
                  controls
                  className="w-full rounded-lg bg-slate-900 aspect-video"
                  src={previewContent.videoUrl}
                />
              ) : (
                <div className="aspect-video rounded-lg bg-slate-100 flex items-center justify-center text-sm text-slate-500">
                  Loading preview stream…
                </div>
              )}
            </div>
          )}

          {/* Reviews */}
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">Student reviews</h2>

            {activeEnrollment && (
              <form
                onSubmit={handleReviewSubmit}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
              >
                <div className="text-sm font-semibold text-[#0F172A]">Write a review</div>
                <div className="flex items-center gap-3">
                  <label htmlFor="rating-select" className="text-xs text-slate-600">
                    Rating
                  </label>
                  <select
                    id="rating-select"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="h-9 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value={5}>5 / 5 — Excellent</option>
                    <option value={4}>4 / 5 — Very good</option>
                    <option value={3}>3 / 5 — Solid</option>
                    <option value={2}>2 / 5 — Needs work</option>
                    <option value={1}>1 / 5 — Poor</option>
                  </select>
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                  minLength={4}
                  maxLength={1000}
                  rows={3}
                  placeholder="Share what stood out in this course…"
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs text-slate-600">{reviewMessage}</span>
                  <button
                    type="submit"
                    disabled={reviewBusy}
                    className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60"
                  >
                    {reviewBusy ? 'Publishing…' : 'Submit review'}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-[#0F172A]">{rev.userName}</span>
                    <span className="tabular-nums font-mono">
                      {rev.rating}/5 · {formatDate(rev.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
              {reviews.length === 0 && (
                <p className="text-sm text-slate-500">No student reviews submitted yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Right column: Purchase / Access Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <MediaCover
            src={course.thumbnailUrl}
            alt={course.title}
            title={course.title}
            category={course.categoryName}
            aspectClass="aspect-[16/9]"
          />

          <div className="p-6 space-y-5">
            {activeEnrollment ? (
              <div className="space-y-4">
                <div className="text-xs font-semibold text-[#059669]">Enrolled · Full access active</div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-600 tabular-nums">
                    <span>Course progress</span>
                    <span className="font-mono">{activeEnrollment.progressPercent || 0}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1E3A8A] transition-all"
                      style={{ width: `${activeEnrollment.progressPercent || 0}%` }}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      page: 'learn',
                      courseId: course.id,
                      lessonId: activeEnrollment.lastLessonId || lessons[0]?.id,
                    })
                  }
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] transition-colors"
                >
                  {activeEnrollment.lastLessonId ? 'Resume learning' : 'Start course'}
                </button>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <div className="flex items-baseline gap-2.5 tabular-nums">
                    <span className="font-mono text-3xl font-semibold text-[#0F172A]">
                      {formatCurrency(finalTotal)}
                    </span>
                    {discountPct > 0 && (
                      <span className="font-mono text-sm text-slate-400 line-through">
                        {formatCurrency(course.priceInr)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    Includes {gstPercent}% GST ({formatCurrency(gstAmount)}) · Lifetime access
                  </p>
                </div>

                {/* Coupon input */}
                <form onSubmit={handleApplyCoupon} className="space-y-2">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        placeholder="Coupon code"
                        aria-label="Coupon code"
                        className="w-full h-9 pl-8 pr-3 text-xs font-mono uppercase bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="px-3 h-9 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                    >
                      Apply
                    </button>
                  </div>
                  {couponMessage && (
                    <p className={`text-xs ${appliedCoupon ? 'text-[#059669]' : 'text-slate-600'}`}>
                      {couponMessage}
                    </p>
                  )}
                </form>

                {appliedCoupon && (
                  <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3 tabular-nums font-mono">
                    <div className="flex justify-between">
                      <span>Course price</span>
                      <span>{formatCurrency(basePrice)}</span>
                    </div>
                    <div className="flex justify-between text-[#059669]">
                      <span>Coupon ({appliedCoupon.code})</span>
                      <span>-{formatCurrency(discountAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>GST ({gstPercent}%)</span>
                      <span>{formatCurrency(gstAmount)}</span>
                    </div>
                    <div className="flex justify-between font-semibold text-[#0F172A] pt-1 border-t border-slate-100">
                      <span>Total payable</span>
                      <span>{formatCurrency(finalTotal)}</span>
                    </div>
                  </div>
                )}

                {checkoutError && (
                  <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 leading-relaxed">
                    {checkoutError}
                  </div>
                )}

                {checkoutSuccess && (
                  <div className="text-xs text-[#059669] bg-emerald-50 border border-emerald-200 rounded-lg p-3 leading-relaxed">
                    {checkoutSuccess}
                  </div>
                )}

                <button
                  type="button"
                  disabled={checkoutBusy}
                  onClick={handlePurchase}
                  className="w-full py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 transition-colors"
                >
                  {checkoutBusy ? 'Initializing checkout…' : user ? 'Enroll now' : 'Sign in to enroll'}
                </button>

                <div className="flex items-start gap-2 text-xs text-slate-500 pt-1">
                  <ShieldCheck className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    {gatewayStatus?.configured
                      ? `Razorpay ${gatewayStatus.mode === 'live' ? 'live' : 'test'} mode active. Signatures are verified server-side.`
                      : 'Server-side Razorpay verification ready. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings → Secrets to process test-mode payments.'}
                  </span>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
