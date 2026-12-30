import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import {
  fetchCategories,
  fetchInstructors,
  fetchPlatformSettings,
  fetchPublishedCourses,
  fetchUserEnrollments,
} from './lib/firestoreApi.ts';
import { seedStarterCurriculum } from './lib/seedData.ts';
import type {
  AppRoute,
  Category,
  Course,
  Enrollment,
  Instructor,
  PlatformSetting,
} from './lib/types.ts';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { CourseDetailPage } from './pages/CourseDetailPage.tsx';
import { CoursesPage } from './pages/CoursesPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { LearnPage } from './pages/LearnPage.tsx';
import { AboutPage, ContactPage, PricingPage } from './pages/StaticPages.tsx';
import { StudentDashboardPage } from './pages/StudentDashboardPage.tsx';

function AppShell() {
  const { user, authReady } = useAuth();
  const [route, setRoute] = useState<AppRoute>({ page: 'home' });
  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [settings, setSettings] = useState<PlatformSetting | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [seeding, setSeeding] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [c, cat, inst, set] = await Promise.all([
        fetchPublishedCourses(),
        fetchCategories(),
        fetchInstructors(),
        fetchPlatformSettings().catch(() => null),
      ]);
      setCourses(c);
      setCategories(cat);
      setInstructors(inst);
      setSettings(set);
    } catch {
      // Errors logged via handleFirestoreError
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const loadEnrollments = useCallback(async () => {
    if (!user) {
      setEnrollments([]);
      return;
    }
    try {
      const list = await fetchUserEnrollments(user.uid);
      setEnrollments(list);
    } catch {
      setEnrollments([]);
    }
  }, [user]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (authReady) {
      loadEnrollments();
    }
  }, [authReady, loadEnrollments]);

  const handleSeedCatalog = async () => {
    setSeeding(true);
    try {
      await seedStarterCurriculum();
      await loadCatalog();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#0F172A]">
      <Navbar
        route={route}
        onNavigate={setRoute}
        siteName={settings?.siteName || 'Kovale Academy'}
      />

      <div className="flex-1">
        {route.page === 'home' && (
          <HomePage
            courses={courses}
            categories={categories}
            instructors={instructors}
            enrollments={enrollments}
            loading={loadingCatalog}
            announcementText={settings?.announcementText}
            onNavigate={setRoute}
            onSeedCatalog={handleSeedCatalog}
            seeding={seeding}
          />
        )}

        {route.page === 'courses' && (
          <CoursesPage
            courses={courses}
            categories={categories}
            enrollments={enrollments}
            initialCategory={route.category}
            initialQuery={route.query}
            loading={loadingCatalog}
            onNavigate={setRoute}
          />
        )}

        {route.page === 'course-detail' && (
          <CourseDetailPage
            courseId={route.courseId}
            enrollments={enrollments}
            gstPercent={settings?.gstPercent ?? 18}
            onNavigate={setRoute}
            onEnrollmentUpdated={loadEnrollments}
          />
        )}

        {route.page === 'learn' && (
          <LearnPage
            courseId={route.courseId}
            initialLessonId={route.lessonId}
            enrollments={enrollments}
            onNavigate={setRoute}
            onProgressUpdated={loadEnrollments}
          />
        )}

        {route.page === 'pricing' && <PricingPage onNavigate={setRoute} />}
        {route.page === 'about' && <AboutPage onNavigate={setRoute} />}
        {route.page === 'contact' && (
          <ContactPage supportEmail={settings?.supportEmail} />
        )}

        {route.page === 'auth' && (
          <AuthPage initialMode={route.mode} onNavigate={setRoute} />
        )}

        {route.page === 'dashboard' && (
          <StudentDashboardPage
            initialTab={route.tab}
            courses={courses}
            enrollments={enrollments}
            onNavigate={setRoute}
          />
        )}

        {route.page === 'admin' && (
          <AdminDashboardPage
            initialTab={route.tab}
            categories={categories}
            instructors={instructors}
            settings={settings}
            onDataChanged={loadCatalog}
          />
        )}
      </div>

      <Footer
        onNavigate={setRoute}
        siteName={settings?.siteName || 'Kovale Academy'}
        supportEmail={settings?.supportEmail}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
