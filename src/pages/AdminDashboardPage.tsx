import {
  BarChart3,
  BookOpen,
  FolderTree,
  Inbox,
  Plus,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
  UserSquare2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext.tsx';
import {
  deleteCouponAdmin,
  deleteCourseAdmin,
  fetchAllCouponsAdmin,
  fetchAllCoursesAdmin,
  fetchAllInquiriesAdmin,
  fetchAllOrdersAdmin,
  fetchAllPaymentsAdmin,
  fetchAllUsersAdmin,
  fetchCourseLessons,
  fetchLessonContent,
  markInquiryReviewed,
  saveCategoryAdmin,
  saveCouponAdmin,
  saveCourseAdmin,
  saveInstructorAdmin,
  saveLessonAdmin,
  savePlatformSettingsAdmin,
  toggleCouponAdmin,
} from '../lib/firestoreApi.ts';
import { formatCurrency, formatDate, sanitizeId, slugify } from '../lib/format.ts';
import { seedStarterCurriculum } from '../lib/seedData.ts';
import type {
  Category,
  Coupon,
  Course,
  CourseLevel,
  Inquiry,
  Instructor,
  LessonMeta,
  OrderRecord,
  PaymentRecord,
  PlatformSetting,
  UserProfile,
} from '../lib/types.ts';

type AdminTab =
  | 'analytics'
  | 'courses'
  | 'categories'
  | 'instructors'
  | 'students'
  | 'orders'
  | 'coupons'
  | 'inquiries'
  | 'settings';

interface AdminDashboardPageProps {
  initialTab?: AdminTab;
  categories: Category[];
  instructors: Instructor[];
  settings: PlatformSetting | null;
  onDataChanged: () => Promise<void>;
}

const THUMBNAIL_PRESETS = [
  { label: 'Architecture Desk', url: '/src/assets/images/course_fullstack_arch_1798605239052.jpg' },
  { label: 'Analytics Curves', url: '/src/assets/images/course_data_science_1798605237994.jpg' },
  { label: 'Design Grid', url: '/src/assets/images/course_ui_systems_1798605238778.jpg' },
  { label: 'Security Vault', url: '/src/assets/images/course_cloud_security_1798605238752.jpg' },
  { label: 'Typographic Cover', url: '' },
];

export function AdminDashboardPage({
  initialTab = 'analytics',
  categories,
  instructors,
  settings,
  onDataChanged,
}: AdminDashboardPageProps) {
  const { user, isAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [courses, setCourses] = useState<Course[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [seeding, setSeeding] = useState(false);

  // Course editor state
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseForm, setCourseForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    categoryId: categories[0]?.id || 'cat-engineering',
    instructorId: instructors[0]?.id || 'inst-arjun-mehta',
    level: 'Intermediate' as CourseLevel,
    durationLabel: '10h 00m',
    priceInr: 4999,
    discountPriceInr: 2999,
    thumbnailUrl: THUMBNAIL_PRESETS[0].url,
    published: true,
    featured: false,
    bestseller: false,
  });

  // Lesson manager state
  const [lessonCourse, setLessonCourse] = useState<Course | null>(null);
  const [courseLessons, setCourseLessons] = useState<LessonMeta[]>([]);
  const [lessonForm, setLessonForm] = useState({
    lessonId: '',
    title: '',
    description: '',
    order: 1,
    durationMinutes: 25,
    isPreview: false,
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    resourceName: '',
    resourceUrl: '',
    notes: '',
  });

  // Category / Instructor / Coupon / Settings forms
  const [catForm, setCatForm] = useState({ name: '', description: '', sortOrder: categories.length + 1 });
  const [instForm, setInstForm] = useState({ name: '', title: '', bio: '', expertise: '', avatarUrl: '' });
  const [couponForm, setCouponForm] = useState({ code: '', description: '', discountPercent: 15, maxUses: 200 });
  const [settingsForm, setSettingsForm] = useState({
    siteName: settings?.siteName || 'Kovale Academy',
    tagline: settings?.tagline || '',
    supportEmail: settings?.supportEmail || 'support@kovaleacademy.edu',
    currency: (settings?.currency || 'INR') as 'INR' | 'USD',
    gstPercent: settings?.gstPercent ?? 18,
    announcementText: settings?.announcementText || '',
  });

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [c, u, o, p, cp, inq] = await Promise.all([
        fetchAllCoursesAdmin(),
        fetchAllUsersAdmin(),
        fetchAllOrdersAdmin(),
        fetchAllPaymentsAdmin(),
        fetchAllCouponsAdmin(),
        fetchAllInquiriesAdmin(),
      ]);
      setCourses(c);
      setUsers(u);
      setOrders(o);
      setPayments(p);
      setCoupons(cp);
      setInquiries(inq);
    } catch {
      setFeedback('Some admin collections could not be loaded. Verify admin privileges.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (settings) {
      setSettingsForm({
        siteName: settings.siteName,
        tagline: settings.tagline || '',
        supportEmail: settings.supportEmail,
        currency: settings.currency,
        gstPercent: settings.gstPercent,
        announcementText: settings.announcementText || '',
      });
    }
  }, [settings]);

  const paidOrders = useMemo(() => orders.filter((o) => o.status === 'paid'), [orders]);
  const totalRevenue = useMemo(
    () => paidOrders.reduce((sum, o) => sum + (o.finalAmountInr || 0), 0),
    [paidOrders]
  );

  const monthlyRevenueData = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of paidOrders) {
      const d =
        o.createdAt && typeof o.createdAt === 'object' && 'toDate' in o.createdAt
          ? o.createdAt.toDate()
          : new Date();
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      map.set(key, (map.get(key) || 0) + (o.finalAmountInr || 0));
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, revenue]) => ({ month, revenue }));
  }, [paidOrders]);

  const enrollmentByCourse = useMemo(
    () =>
      courses
        .slice(0, 8)
        .map((c) => ({
          name: c.title.split(' ').slice(0, 3).join(' '),
          students: c.enrollmentCount || 0,
        })),
    [courses]
  );

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Administrator access required</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          This workspace is restricted to verified academy administrators.
        </p>
      </div>
    );
  }

  const handleSeed = async () => {
    setSeeding(true);
    setFeedback('');
    try {
      const res = await seedStarterCurriculum();
      setFeedback(
        `Published starter catalog: ${res.courses} courses, ${res.lessons} lessons, ${res.categories} categories, ${res.coupons} coupons.`
      );
      await Promise.all([loadAll(), onDataChanged()]);
    } catch {
      setFeedback('Could not seed starter curriculum. Ensure your admin email is verified.');
    } finally {
      setSeeding(false);
    }
  };

  const openNewCourse = () => {
    setEditingCourseId(null);
    setCourseForm({
      title: '',
      subtitle: '',
      description: '',
      categoryId: categories[0]?.id || '',
      instructorId: instructors[0]?.id || '',
      level: 'Intermediate',
      durationLabel: '10h 00m',
      priceInr: 4999,
      discountPriceInr: 2999,
      thumbnailUrl: THUMBNAIL_PRESETS[0].url,
      published: true,
      featured: false,
      bestseller: false,
    });
    setShowCourseForm(true);
  };

  const openEditCourse = (c: Course) => {
    setEditingCourseId(c.id);
    setCourseForm({
      title: c.title,
      subtitle: c.subtitle || '',
      description: c.description,
      categoryId: c.categoryId,
      instructorId: c.instructorId,
      level: c.level,
      durationLabel: c.durationLabel,
      priceInr: c.priceInr,
      discountPriceInr: c.discountPriceInr,
      thumbnailUrl: c.thumbnailUrl || '',
      published: c.published,
      featured: Boolean(c.featured),
      bestseller: Boolean(c.bestseller),
    });
    setShowCourseForm(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((x) => x.id === courseForm.categoryId);
    const inst = instructors.find((x) => x.id === courseForm.instructorId);
    const id = editingCourseId || `course-${sanitizeId(slugify(courseForm.title)).slice(0, 40)}-${Date.now().toString(36)}`;
    try {
      await saveCourseAdmin(
        id,
        {
          title: courseForm.title,
          slug: slugify(courseForm.title) || id,
          subtitle: courseForm.subtitle,
          description: courseForm.description,
          categoryId: courseForm.categoryId || 'general',
          categoryName: cat?.name || 'General',
          instructorId: courseForm.instructorId || 'faculty',
          instructorName: inst?.name || 'Faculty',
          level: courseForm.level,
          durationLabel: courseForm.durationLabel,
          priceInr: Number(courseForm.priceInr),
          discountPriceInr: Math.min(Number(courseForm.priceInr), Number(courseForm.discountPriceInr)),
          thumbnailUrl: courseForm.thumbnailUrl,
          published: courseForm.published,
          featured: courseForm.featured,
          bestseller: courseForm.bestseller,
          lessonCount: 0,
          enrollmentCount: 0,
          ratingAvg: 5,
          reviewCount: 0,
          highlights: [],
        },
        !editingCourseId
      );
      setShowCourseForm(false);
      setFeedback(editingCourseId ? 'Course updated.' : 'New course created.');
      await Promise.all([loadAll(), onDataChanged()]);
    } catch {
      setFeedback('Could not save course. Check field lengths and numeric pricing.');
    }
  };

  const openLessonManager = async (course: Course) => {
    setLessonCourse(course);
    const ls = await fetchCourseLessons(course.id);
    setCourseLessons(ls);
    setLessonForm({
      lessonId: '',
      title: '',
      description: '',
      order: ls.length + 1,
      durationMinutes: 25,
      isPreview: ls.length === 0,
      videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
      resourceName: '',
      resourceUrl: '',
      notes: '',
    });
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lessonCourse) return;
    const lessonId = lessonForm.lessonId || `lesson-${Date.now().toString(36)}`;
    try {
      await saveLessonAdmin({
        courseId: lessonCourse.id,
        lessonId,
        title: lessonForm.title,
        description: lessonForm.description,
        order: Number(lessonForm.order),
        durationMinutes: Number(lessonForm.durationMinutes),
        isPreview: lessonForm.isPreview,
        videoUrl: lessonForm.videoUrl,
        resourceName: lessonForm.resourceName,
        resourceUrl: lessonForm.resourceUrl,
        notes: lessonForm.notes,
      });
      const refreshed = await fetchCourseLessons(lessonCourse.id);
      setCourseLessons(refreshed);
      setLessonForm({
        lessonId: '',
        title: '',
        description: '',
        order: refreshed.length + 1,
        durationMinutes: 25,
        isPreview: false,
        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        resourceName: '',
        resourceUrl: '',
        notes: '',
      });
      setFeedback('Lesson saved.');
    } catch {
      setFeedback('Could not save lesson. Verify URLs start with https://.');
    }
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'courses', label: 'Courses', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <FolderTree className="w-4 h-4" /> },
    { id: 'instructors', label: 'Instructors', icon: <UserSquare2 className="w-4 h-4" /> },
    { id: 'students', label: 'Students', icon: <Users className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'coupons', label: 'Coupons', icon: <Tag className="w-4 h-4" /> },
    { id: 'inquiries', label: 'Inquiries', icon: <Inbox className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Admin Sidebar */}
      <aside className="lg:col-span-3 xl:col-span-2 lg:sticky lg:top-24 space-y-1">
        <div className="px-3 pb-3 border-b border-slate-200 mb-2">
          <div className="text-xs text-slate-500">Administration</div>
          <div className="text-sm font-semibold text-[#0F172A]">Console</div>
        </div>
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setFeedback('');
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-slate-900 text-white font-medium'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </aside>

      {/* Main Panel */}
      <main className="lg:col-span-9 xl:col-span-10 space-y-6 min-w-0">
        {feedback && (
          <div className="text-xs bg-slate-900 text-white px-4 py-3 rounded-lg flex items-center justify-between gap-4">
            <span>{feedback}</span>
            <button type="button" onClick={() => setFeedback('')} className="text-slate-300 hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        {/* Analytics */}
        {tab === 'analytics' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Overview & analytics</h1>
              {courses.length === 0 && (
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeed}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap"
                >
                  {seeding ? 'Publishing…' : 'Seed starter catalog (6 courses)'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">Verified revenue</div>
                <div className="font-mono tabular-nums text-2xl font-semibold text-[#0F172A] mt-2">
                  {formatCurrency(totalRevenue)}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">Orders (paid / total)</div>
                <div className="font-mono tabular-nums text-2xl font-semibold text-[#0F172A] mt-2">
                  {paidOrders.length} / {orders.length}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">Registered students</div>
                <div className="font-mono tabular-nums text-2xl font-semibold text-[#0F172A] mt-2">
                  {users.length}
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <div className="text-xs text-slate-500">Published courses</div>
                <div className="font-mono tabular-nums text-2xl font-semibold text-[#0F172A] mt-2">
                  {courses.filter((c) => c.published).length}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-sm font-semibold text-[#0F172A]">Enrollments by course</h2>
                {enrollmentByCourse.length > 0 ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={enrollmentByCourse} margin={{ top: 8, right: 8, left: -12, bottom: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} angle={-15} textAnchor="end" />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip />
                        <Bar dataKey="students" fill="#1E3A8A" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                    No course enrollment data yet.
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-sm font-semibold text-[#0F172A]">Monthly verified revenue</h2>
                {monthlyRevenueData.length > 0 ? (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlyRevenueData} margin={{ top: 8, right: 8, left: -4, bottom: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip />
                        <Bar dataKey="revenue" fill="#0F172A" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-64 flex items-center justify-center text-sm text-slate-500">
                    Verified payment transactions will chart here automatically.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-sm font-semibold text-[#0F172A] mb-3">Recent payments</h2>
              <div className="text-xs text-slate-600">
                {payments.length} captured gateway records stored securely in Firestore.
              </div>
            </div>
          </div>
        )}

        {/* Courses & Lessons */}
        {tab === 'courses' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Courses</h1>
              <div className="flex items-center gap-2">
                {courses.length === 0 && (
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeed}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                  >
                    Seed starter catalog
                  </button>
                )}
                <button
                  type="button"
                  onClick={openNewCourse}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF]"
                >
                  <Plus className="w-4 h-4" />
                  New course
                </button>
              </div>
            </div>

            {showCourseForm && (
              <form onSubmit={handleSaveCourse} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-semibold text-[#0F172A]">
                  {editingCourseId ? 'Edit course' : 'Add new course'}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Title</label>
                    <input
                      required
                      minLength={3}
                      value={courseForm.title}
                      onChange={(e) => setCourseForm((f) => ({ ...f, title: e.target.value }))}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Duration label</label>
                    <input
                      required
                      value={courseForm.durationLabel}
                      onChange={(e) => setCourseForm((f) => ({ ...f, durationLabel: e.target.value }))}
                      placeholder="12h 30m"
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Category</label>
                    <select
                      value={courseForm.categoryId}
                      onChange={(e) => setCourseForm((f) => ({ ...f, categoryId: e.target.value }))}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Instructor</label>
                    <select
                      value={courseForm.instructorId}
                      onChange={(e) => setCourseForm((f) => ({ ...f, instructorId: e.target.value }))}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {instructors.map((i) => (
                        <option key={i.id} value={i.id}>{i.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">List price (INR)</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={courseForm.priceInr}
                      onChange={(e) => setCourseForm((f) => ({ ...f, priceInr: Number(e.target.value) }))}
                      className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Discount price (INR)</label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={courseForm.discountPriceInr}
                      onChange={(e) => setCourseForm((f) => ({ ...f, discountPriceInr: Number(e.target.value) }))}
                      className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Level</label>
                    <select
                      value={courseForm.level}
                      onChange={(e) => setCourseForm((f) => ({ ...f, level: e.target.value as CourseLevel }))}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-slate-700">Thumbnail preset</label>
                    <select
                      value={courseForm.thumbnailUrl}
                      onChange={(e) => setCourseForm((f) => ({ ...f, thumbnailUrl: e.target.value }))}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {THUMBNAIL_PRESETS.map((p) => (
                        <option key={p.label} value={p.url}>{p.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Short subtitle</label>
                  <input
                    value={courseForm.subtitle}
                    onChange={(e) => setCourseForm((f) => ({ ...f, subtitle: e.target.value }))}
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-slate-700">Description</label>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={courseForm.description}
                    onChange={(e) => setCourseForm((f) => ({ ...f, description: e.target.value }))}
                    className="w-full p-3 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex items-center gap-6 text-xs text-slate-700">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={courseForm.published}
                      onChange={(e) => setCourseForm((f) => ({ ...f, published: e.target.checked }))}
                    />
                    Published
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={courseForm.featured}
                      onChange={(e) => setCourseForm((f) => ({ ...f, featured: e.target.checked }))}
                    />
                    Featured
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={courseForm.bestseller}
                      onChange={(e) => setCourseForm((f) => ({ ...f, bestseller: e.target.checked }))}
                    />
                    Bestseller
                  </label>
                </div>
                <div className="flex items-center gap-2 pt-2">
                  <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg">
                    Save course
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCourseForm(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {lessonCourse && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <div>
                    <div className="text-xs text-slate-500">Lesson manager</div>
                    <h2 className="text-base font-semibold text-[#0F172A]">{lessonCourse.title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLessonCourse(null)}
                    className="text-xs text-slate-500 hover:text-slate-900"
                  >
                    Close
                  </button>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {courseLessons.map((l) => (
                    <div key={l.id} className="p-3 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <span className="font-mono text-xs text-slate-400 mr-2">{l.order}.</span>
                        <span className="font-medium text-[#0F172A]">{l.title}</span>
                        <span className="text-xs text-slate-500 ml-2">
                          {l.durationMinutes}m {l.isPreview ? '· Preview' : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const content = await fetchLessonContent(lessonCourse.id, l.id).catch(() => null);
                          setLessonForm({
                            lessonId: l.id,
                            title: l.title,
                            description: l.description || '',
                            order: l.order,
                            durationMinutes: l.durationMinutes,
                            isPreview: l.isPreview,
                            videoUrl: content?.videoUrl || '',
                            resourceName: content?.resourceName || l.resourceName || '',
                            resourceUrl: content?.resourceUrl || '',
                            notes: content?.notes || '',
                          });
                        }}
                        className="text-xs text-[#1E3A8A] font-medium"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSaveLesson} className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <input
                    required
                    placeholder="Lesson title"
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm((f) => ({ ...f, title: e.target.value }))}
                    className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      placeholder="Order"
                      value={lessonForm.order}
                      onChange={(e) => setLessonForm((f) => ({ ...f, order: Number(e.target.value) }))}
                      className="h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                    <input
                      type="number"
                      min={1}
                      placeholder="Minutes"
                      value={lessonForm.durationMinutes}
                      onChange={(e) => setLessonForm((f) => ({ ...f, durationMinutes: Number(e.target.value) }))}
                      className="h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <input
                    required
                    placeholder="Video URL (https://...)"
                    value={lessonForm.videoUrl}
                    onChange={(e) => setLessonForm((f) => ({ ...f, videoUrl: e.target.value }))}
                    className="md:col-span-2 h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                  <input
                    placeholder="Resource filename (optional)"
                    value={lessonForm.resourceName}
                    onChange={(e) => setLessonForm((f) => ({ ...f, resourceName: e.target.value }))}
                    className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
                  />
                  <label className="flex items-center gap-2 text-xs text-slate-700 px-1">
                    <input
                      type="checkbox"
                      checked={lessonForm.isPreview}
                      onChange={(e) => setLessonForm((f) => ({ ...f, isPreview: e.target.checked }))}
                    />
                    Free preview lesson
                  </label>
                  <textarea
                    placeholder="Lesson notes & exercise summary"
                    rows={3}
                    value={lessonForm.notes}
                    onChange={(e) => setLessonForm((f) => ({ ...f, notes: e.target.value }))}
                    className="md:col-span-2 p-3 text-sm border border-slate-300 rounded-lg"
                  />
                  <div className="md:col-span-2">
                    <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg">
                      {lessonForm.lessonId ? 'Update lesson' : 'Add lesson'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 text-left">
                    <tr>
                      <th className="py-3 px-5 font-medium">Course</th>
                      <th className="py-3 px-4 font-medium">Category</th>
                      <th className="py-3 px-4 font-medium text-right">Price</th>
                      <th className="py-3 px-4 font-medium">Status</th>
                      <th className="py-3 px-5 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {courses.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-5 font-medium text-[#0F172A]">{c.title}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{c.categoryName}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatCurrency(c.discountPriceInr)}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">
                          {c.published ? 'Published' : 'Draft'}
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap space-x-3 text-xs">
                          <button type="button" onClick={() => openLessonManager(c)} className="text-[#1E3A8A] font-medium">
                            Lessons
                          </button>
                          <button type="button" onClick={() => openEditCourse(c)} className="text-slate-700 font-medium">
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteCourseAdmin(c.id);
                              setFeedback('Course deleted.');
                              await Promise.all([loadAll(), onDataChanged()]);
                            }}
                            className="text-red-700 font-medium"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {!loading && courses.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                          No courses yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Categories */}
        {tab === 'categories' && (
          <div className="space-y-6">
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Categories</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const id = `cat-${sanitizeId(slugify(catForm.name))}`;
                await saveCategoryAdmin(id, {
                  name: catForm.name,
                  slug: slugify(catForm.name),
                  description: catForm.description,
                  sortOrder: Number(catForm.sortOrder),
                });
                setCatForm({ name: '', description: '', sortOrder: categories.length + 2 });
                setFeedback('Category saved.');
                await onDataChanged();
              }}
              className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-3 items-end"
            >
              <input
                required
                placeholder="Category name"
                value={catForm.name}
                onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <input
                placeholder="Short description"
                value={catForm.description}
                onChange={(e) => setCatForm((f) => ({ ...f, description: e.target.value }))}
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <button type="submit" className="h-10 px-4 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg">
                Add category
              </button>
            </form>
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {categories.map((cat) => (
                <div key={cat.id} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A]">{cat.name}</div>
                    <div className="text-xs text-slate-500">{cat.description}</div>
                  </div>
                  <span className="text-xs font-mono text-slate-400">{cat.slug}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Instructors */}
        {tab === 'instructors' && (
          <div className="space-y-6">
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Instructors</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const id = `inst-${sanitizeId(slugify(instForm.name))}`;
                await saveInstructorAdmin(id, instForm);
                setInstForm({ name: '', title: '', bio: '', expertise: '', avatarUrl: '' });
                setFeedback('Instructor added.');
                await onDataChanged();
              }}
              className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-3"
            >
              <input
                required
                placeholder="Full name"
                value={instForm.name}
                onChange={(e) => setInstForm((f) => ({ ...f, name: e.target.value }))}
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <input
                required
                placeholder="Role / title"
                value={instForm.title}
                onChange={(e) => setInstForm((f) => ({ ...f, title: e.target.value }))}
                className="h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <input
                placeholder="Expertise tags"
                value={instForm.expertise}
                onChange={(e) => setInstForm((f) => ({ ...f, expertise: e.target.value }))}
                className="md:col-span-2 h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                required
                minLength={2}
                placeholder="Short faculty biography"
                rows={2}
                value={instForm.bio}
                onChange={(e) => setInstForm((f) => ({ ...f, bio: e.target.value }))}
                className="md:col-span-2 p-3 text-sm border border-slate-300 rounded-lg"
              />
              <div className="md:col-span-2">
                <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg">
                  Add instructor
                </button>
              </div>
            </form>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {instructors.map((inst) => (
                <div key={inst.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                  <div className="text-sm font-semibold text-[#0F172A]">{inst.name}</div>
                  <div className="text-xs text-slate-500">{inst.title}</div>
                  <p className="text-xs text-slate-600 leading-relaxed pt-1">{inst.bio}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Students */}
        {tab === 'students' && (
          <div className="space-y-4">
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Students</h1>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 text-left">
                    <tr>
                      <th className="py-3 px-5 font-medium">Name</th>
                      <th className="py-3 px-4 font-medium">Email</th>
                      <th className="py-3 px-4 font-medium">Role</th>
                      <th className="py-3 px-5 font-medium text-right">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.uid}>
                        <td className="py-3 px-5 font-medium text-[#0F172A]">{u.displayName}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{u.email}</td>
                        <td className="py-3 px-4 text-xs text-slate-600 capitalize">{u.role}</td>
                        <td className="py-3 px-5 text-right text-xs font-mono text-slate-500">
                          {formatDate(u.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Orders */}
        {tab === 'orders' && (
          <div className="space-y-4">
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Orders & payments</h1>
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 text-left">
                    <tr>
                      <th className="py-3 px-5 font-medium">Order</th>
                      <th className="py-3 px-4 font-medium">Student</th>
                      <th className="py-3 px-4 font-medium">Course</th>
                      <th className="py-3 px-4 font-medium text-right">Amount</th>
                      <th className="py-3 px-5 font-medium text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td className="py-3 px-5 font-mono text-xs text-slate-700">{o.id}</td>
                        <td className="py-3 px-4 text-xs text-slate-600">{o.userEmail}</td>
                        <td className="py-3 px-4 text-sm text-[#0F172A]">{o.courseTitle}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatCurrency(o.finalAmountInr, o.currency)}
                        </td>
                        <td className="py-3 px-5 text-right text-xs font-medium">
                          {o.status === 'paid' && o.signatureVerified ? 'Paid · Verified' : o.status}
                        </td>
                      </tr>
                    ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-sm text-slate-500">
                          No orders recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Coupons */}
        {tab === 'coupons' && (
          <div className="space-y-6">
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Coupons & discounts</h1>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await saveCouponAdmin(couponForm.code, {
                  description: couponForm.description,
                  discountPercent: couponForm.discountPercent,
                  maxUses: couponForm.maxUses,
                  active: true,
                });
                setCouponForm({ code: '', description: '', discountPercent: 15, maxUses: 200 });
                setFeedback('Coupon created.');
                await loadAll();
              }}
              className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
            >
              <input
                required
                placeholder="CODE (e.g. SAVE25)"
                value={couponForm.code}
                onChange={(e) => setCouponForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
                className="h-10 px-3 text-sm font-mono uppercase border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                min={1}
                max={95}
                required
                placeholder="Discount %"
                value={couponForm.discountPercent}
                onChange={(e) => setCouponForm((f) => ({ ...f, discountPercent: Number(e.target.value) }))}
                className="h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
              />
              <input
                type="number"
                min={1}
                required
                placeholder="Max uses"
                value={couponForm.maxUses}
                onChange={(e) => setCouponForm((f) => ({ ...f, maxUses: Number(e.target.value) }))}
                className="h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
              />
              <button type="submit" className="h-10 px-4 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg">
                Create coupon
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
              {coupons.map((cp) => (
                <div key={cp.code} className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-mono font-semibold text-[#0F172A]">
                      {cp.code} · {cp.discountPercent}% off
                    </div>
                    <div className="text-xs text-slate-500">
                      {cp.usedCount}/{cp.maxUses} used · {cp.active ? 'Active' : 'Paused'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleCouponAdmin(cp.code, !cp.active);
                        await loadAll();
                      }}
                      className="text-[#1E3A8A] font-medium"
                    >
                      {cp.active ? 'Pause' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete coupon ${cp.code}`}
                      onClick={async () => {
                        await deleteCouponAdmin(cp.code);
                        await loadAll();
                      }}
                      className="text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Inquiries */}
        {tab === 'inquiries' && (
          <div className="space-y-4">
            <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Contact inquiries</h1>
            <div className="space-y-3">
              {inquiries.map((inq) => (
                <div key={inq.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#0F172A]">{inq.subject}</div>
                      <div className="text-xs text-slate-500">
                        {inq.name} · {inq.email} · {formatDate(inq.createdAt)}
                      </div>
                    </div>
                    {inq.status === 'new' ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await markInquiryReviewed(inq.id);
                          await loadAll();
                        }}
                        className="text-xs font-medium text-[#1E3A8A]"
                      >
                        Mark reviewed
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">Reviewed</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700">{inq.message}</p>
                </div>
              ))}
              {inquiries.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
                  No contact submissions yet.
                </div>
              )}
            </div>
          </div>
        )}

        {/* Settings */}
        {tab === 'settings' && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await savePlatformSettingsAdmin(settingsForm);
              setFeedback('Platform settings saved.');
              await onDataChanged();
            }}
            className="max-w-xl bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <h1 className="font-display text-2xl font-semibold text-[#0F172A]">Website settings</h1>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Site name</label>
              <input
                required
                value={settingsForm.siteName}
                onChange={(e) => setSettingsForm((f) => ({ ...f, siteName: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Support email</label>
              <input
                type="email"
                required
                value={settingsForm.supportEmail}
                onChange={(e) => setSettingsForm((f) => ({ ...f, supportEmail: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">Currency</label>
                <select
                  value={settingsForm.currency}
                  onChange={(e) => setSettingsForm((f) => ({ ...f, currency: e.target.value as 'INR' | 'USD' }))}
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-700">GST %</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={settingsForm.gstPercent}
                  onChange={(e) => setSettingsForm((f) => ({ ...f, gstPercent: Number(e.target.value) }))}
                  className="w-full h-10 px-3 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">Homepage announcement</label>
              <input
                value={settingsForm.announcementText}
                onChange={(e) => setSettingsForm((f) => ({ ...f, announcementText: e.target.value }))}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button type="submit" className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg">
              Save settings
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
