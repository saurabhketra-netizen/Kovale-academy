import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { fetchUserOrders, updateUserProfile } from '../lib/firestoreApi.ts';
import { formatCurrency, formatDate } from '../lib/format.ts';
import type { AppRoute, Course, Enrollment, OrderRecord } from '../lib/types.ts';

interface StudentDashboardPageProps {
  initialTab?: 'overview' | 'courses' | 'payments' | 'profile';
  courses: Course[];
  enrollments: Enrollment[];
  onNavigate: (next: AppRoute) => void;
}

export function StudentDashboardPage({
  initialTab = 'overview',
  courses,
  enrollments,
  onNavigate,
}: StudentDashboardPageProps) {
  const { user, profile, isAdmin, refreshProfile } = useAuth();
  const [tab, setTab] = useState<'overview' | 'courses' | 'payments' | 'profile'>(initialTab);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState('');

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setHeadline(profile?.headline || '');
    setBio(profile?.bio || '');
  }, [profile, user]);

  useEffect(() => {
    if (!user) return;
    setOrdersLoading(true);
    fetchUserOrders(user.uid)
      .then(setOrders)
      .catch(() => {})
      .finally(() => setOrdersLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Sign in required</h1>
        <p className="text-sm text-slate-600">Sign in to view your enrolled courses, learning progress, and receipts.</p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'auth', mode: 'login' })}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
        >
          Sign in
        </button>
      </div>
    );
  }

  const totalCompleted = enrollments.reduce((sum, e) => sum + (e.completedCount || 0), 0);
  const avgProgress =
    enrollments.length > 0
      ? Math.round(enrollments.reduce((sum, e) => sum + (e.progressPercent || 0), 0) / enrollments.length)
      : 0;
  const totalSpent = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + (o.finalAmountInr || 0), 0);

  const courseMap = new Map(courses.map((c) => [c.id, c]));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMessage('');
    try {
      await updateUserProfile(user.uid, { displayName, headline, bio });
      await refreshProfile();
      setProfileMessage('Profile updated successfully.');
    } catch {
      setProfileMessage('Could not update profile. Ensure your email is verified.');
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1">
          <p className="text-xs text-slate-500">Student portal</p>
          <h1 className="font-display text-3xl font-semibold text-[#0F172A]">
            {profile?.displayName || user.displayName || 'Welcome back'}
          </h1>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate({ page: 'admin', tab: 'analytics' })}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
          >
            Open Admin Console
          </button>
        )}
      </div>

      {/* Tab navigation */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit overflow-x-auto max-w-full">
        {(
          [
            ['overview', 'Overview'],
            ['courses', 'My Courses'],
            ['payments', 'Payment History'],
            ['profile', 'Profile'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tab === id ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="text-xs text-slate-500">Enrolled courses</div>
              <div className="font-mono tabular-nums text-3xl font-semibold text-[#0F172A] mt-2">
                {enrollments.length}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="text-xs text-slate-500">Lessons completed</div>
              <div className="font-mono tabular-nums text-3xl font-semibold text-[#0F172A] mt-2">
                {totalCompleted}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="text-xs text-slate-500">Average progress</div>
              <div className="font-mono tabular-nums text-3xl font-semibold text-[#0F172A] mt-2">
                {avgProgress}%
              </div>
            </div>
          </div>

          {enrollments.length > 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {enrollments.slice(0, 4).map((enr) => (
                <div key={enr.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="text-sm font-semibold text-[#0F172A] truncate">{enr.courseTitle}</div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums font-mono">
                      <span>{enr.completedCount || 0}/{enr.totalLessons || 0} lessons</span>
                      <div className="w-32 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#1E3A8A]" style={{ width: `${enr.progressPercent || 0}%` }} />
                      </div>
                      <span>{enr.progressPercent || 0}%</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ page: 'learn', courseId: enr.courseId, lessonId: enr.lastLessonId || undefined })
                    }
                    className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
                  >
                    {enr.lastLessonId ? 'Resume lesson' : 'Start course'}
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-10 space-y-3">
              <h2 className="text-base font-semibold text-[#0F172A]">You have not enrolled in any courses yet</h2>
              <p className="text-sm text-slate-600 max-w-lg">
                Browse the catalog to preview opening lectures and enroll in full structured tracks.
              </p>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'courses' })}
                className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF]"
              >
                Browse catalog
              </button>
            </div>
          )}
        </div>
      )}

      {tab === 'courses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {enrollments.map((enr) => {
            const c = courseMap.get(enr.courseId);
            return (
              <div key={enr.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
                <div className="space-y-2">
                  <div className="text-xs text-slate-500">
                    {c?.categoryName || 'Enrolled course'} · Enrolled {formatDate(enr.enrolledAt)}
                  </div>
                  <h2 className="text-lg font-semibold text-[#0F172A]">{enr.courseTitle}</h2>
                  <div className="pt-2 space-y-1.5">
                    <div className="flex justify-between text-xs text-slate-600 font-mono tabular-nums">
                      <span>{enr.completedCount || 0} of {enr.totalLessons || 0} lessons complete</span>
                      <span>{enr.progressPercent || 0}%</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#1E3A8A]" style={{ width: `${enr.progressPercent || 0}%` }} />
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({ page: 'learn', courseId: enr.courseId, lessonId: enr.lastLessonId || undefined })
                  }
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] w-fit"
                >
                  {enr.lastLessonId ? 'Resume from last lesson' : 'Begin learning'}
                </button>
              </div>
            );
          })}
          {enrollments.length === 0 && (
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-10 text-sm text-slate-600">
              No active enrollments found.
            </div>
          )}
        </div>
      )}

      {tab === 'payments' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0F172A]">Order & payment history</h2>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              Total verified: {formatCurrency(totalSpent)}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 text-left">
                <tr>
                  <th className="py-3 px-6 font-medium">Order ID</th>
                  <th className="py-3 px-4 font-medium">Course</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Amount</th>
                  <th className="py-3 px-6 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-6 font-mono text-xs text-slate-700">{order.id}</td>
                    <td className="py-3 px-4 text-[#0F172A]">{order.courseTitle}</td>
                    <td className="py-3 px-4 text-xs text-slate-500 font-mono tabular-nums">
                      {formatDate(order.createdAt)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#0F172A]">
                      {formatCurrency(order.finalAmountInr, order.currency)}
                    </td>
                    <td className="py-3 px-6 text-right text-xs font-medium">
                      {order.status === 'paid' && order.signatureVerified
                        ? 'Paid · Verified'
                        : order.status === 'failed'
                          ? 'Failed'
                          : order.status === 'refunded'
                            ? 'Refunded'
                            : 'Pending'}
                    </td>
                  </tr>
                ))}
                {!ordersLoading && orders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-sm text-slate-500">
                      No payment orders recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="max-w-xl bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700" htmlFor="prof-email">Email</label>
            <input
              id="prof-email"
              value={user.email || ''}
              disabled
              className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700" htmlFor="prof-name">Display name</label>
            <input
              id="prof-name"
              required
              minLength={1}
              maxLength={120}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700" htmlFor="prof-headline">Headline</label>
            <input
              id="prof-headline"
              maxLength={160}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-700" htmlFor="prof-bio">Bio</label>
            <textarea
              id="prof-bio"
              rows={4}
              maxLength={600}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>
          {profileMessage && <p className="text-xs text-[#059669]">{profileMessage}</p>}
          <button
            type="submit"
            disabled={profileSaving}
            className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {profileSaving ? 'Saving…' : 'Save profile'}
          </button>
        </form>
      )}
    </div>
  );
}
