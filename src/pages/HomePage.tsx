import { ArrowRight, ChevronDown, Search } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { getInitials } from '../lib/format.ts';
import { HERO_IMAGE, LEAD_INSTRUCTOR_IMAGE } from '../lib/seedData.ts';
import type { AppRoute, Category, Course, Enrollment, Instructor } from '../lib/types.ts';
import { CourseCard } from '../components/CourseCard.tsx';

interface HomePageProps {
  courses: Course[];
  categories: Category[];
  instructors: Instructor[];
  enrollments: Enrollment[];
  loading: boolean;
  announcementText?: string;
  onNavigate: (next: AppRoute) => void;
  onSeedCatalog?: () => Promise<void>;
  seeding?: boolean;
}

const TESTIMONIALS = [
  {
    quote:
      'Before taking the Full-Stack Architecture course, our payment webhooks dropped retries during traffic spikes. After refactoring with idempotent verification, we processed 42,000 test and live orders with zero reconciliation drift.',
    name: 'Priya Subramanian',
    role: 'Senior Backend Engineer',
    org: 'Finledger Systems',
  },
  {
    quote:
      'Claire Dubois breaks down cohort analytics with rare clarity. Our product team replaced vanity dashboards with retention curves and cut quarterly reporting prep from two days to twenty minutes.',
    name: 'Daniel Kowalski',
    role: 'Product Analytics Lead',
    org: 'Northbeam Commerce',
  },
  {
    quote:
      'The Design Systems curriculum gave our engineers a shared typographic and contrast standard. Accessibility audit issues dropped by 78% before our Q3 enterprise release.',
    name: 'Ananya Chatterjee',
    role: 'Frontend Staff Engineer',
    org: 'Veridian Health',
  },
];

const FAQS = [
  {
    q: 'How long do I retain access after purchasing a course?',
    a: 'Every enrollment includes lifetime access to the video curriculum, lesson notes, downloadable templates, and future curriculum revisions.',
  },
  {
    q: 'How are course payments secured and verified?',
    a: 'Orders are created server-side through the Razorpay Orders API. Enrollment is unlocked only after cryptographic HMAC-SHA256 payment signature verification succeeds on the backend.',
  },
  {
    q: 'Can I preview a lecture before purchasing?',
    a: 'Yes. The opening lesson of every course is marked as a free preview so you can evaluate the instructor’s pacing, curriculum depth, and audio clarity before enrolling.',
  },
  {
    q: 'Do you support team or university cohort licensing?',
    a: 'Yes. Teams of five or more engineers can request invoice billing and multi-seat access from the Pricing or Contact page.',
  },
];

export function HomePage({
  courses,
  categories,
  instructors,
  enrollments,
  loading,
  announcementText,
  onNavigate,
  onSeedCatalog,
  seeding,
}: HomePageProps) {
  const { isAdmin } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const enrolledIds = new Set(enrollments.map((e) => e.courseId));
  const featuredCourses = courses.filter((c) => c.featured).slice(0, 4);
  const displayFeatured = featuredCourses.length > 0 ? featuredCourses : courses.slice(0, 4);
  const bestsellers = courses.filter((c) => c.bestseller).slice(0, 3);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate({ page: 'courses', query: searchTerm.trim() });
  };

  return (
    <div className="space-y-24 pb-12">
      {/* Hero Section: Balanced 2-column split */}
      <section className="max-w-[1200px] mx-auto px-6 pt-12 md:pt-16">
        {announcementText && (
          <p className="text-xs text-[#1E3A8A] font-medium mb-6">{announcementText}</p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2">
            <div className="space-y-6">
              <p className="text-xs font-medium text-slate-500 tracking-wide">
                Independent Technical Academy · Cohort & Self-Paced
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[52px] font-semibold tracking-tight text-[#0F172A] leading-[1.08]">
                Practical mastery for modern engineers and designers
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Structured video courses built by principal architects and staff practitioners. Real systems, verified code patterns, and permanent access to every lesson and resource.
              </p>
            </div>

            <div className="space-y-4 max-w-xl">
              <form onSubmit={handleSearchSubmit} className="flex items-stretch gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search architecture, SQL, security, React..."
                    aria-label="Search courses"
                    className="w-full h-11 pl-10 pr-4 text-sm bg-white border border-slate-300 rounded-lg text-[#0F172A] placeholder:text-slate-400 focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                  />
                </div>
                <button
                  type="submit"
                  className="px-5 h-11 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
                >
                  Search
                </button>
              </form>

              <div className="flex items-center gap-6 text-sm">
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'courses' })}
                  className="inline-flex items-center gap-1.5 font-medium text-[#0F172A] hover:text-[#1E3A8A] transition-colors"
                >
                  Browse full catalog
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'pricing' })}
                  className="text-slate-600 hover:text-[#0F172A] transition-colors"
                >
                  View team pricing
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden bg-slate-200 border border-slate-200">
              <img
                src={HERO_IMAGE}
                alt="Editorial study desk displaying software architecture diagrams beside tall studio windows"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column quantitative proof strip below hero split */}
        <div className="mt-14 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#0F172A]">1,560+</div>
            <div className="text-xs text-slate-600 mt-1">Active learners across 18 countries</div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#0F172A]">82 hrs</div>
            <div className="text-xs text-slate-600 mt-1">Structured HD lecture material</div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#0F172A]">4.86 / 5</div>
            <div className="text-xs text-slate-600 mt-1">Average verified student rating</div>
          </div>
          <div>
            <div className="font-mono tabular-nums text-2xl font-semibold text-[#0F172A]">100%</div>
            <div className="text-xs text-slate-600 mt-1">Server-verified payment protection</div>
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <h2 className="font-display text-3xl font-semibold text-[#0F172A]">Featured courses</h2>
            <p className="text-sm text-slate-600">Core tracks designed for depth, clarity, and immediate production impact.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'courses' })}
            className="text-sm font-medium text-[#1E3A8A] hover:text-[#1E40AF] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            All courses ({courses.length})
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse">
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-4 w-full bg-slate-200 rounded" />
                  <div className="h-4 w-2/3 bg-slate-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : displayFeatured.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {displayFeatured.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                enrolled={enrolledIds.has(course.id)}
                onSelect={(courseId) => onNavigate({ page: 'course-detail', courseId })}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-2 max-w-lg">
              <h3 className="text-lg font-semibold text-[#0F172A]">Catalog ready to publish</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                No courses have been published yet. Sign in with the administrator account to publish the starter 6-course curriculum with syllabus outlines, faculty profiles, and discount coupons.
              </p>
            </div>
            {isAdmin && onSeedCatalog ? (
              <button
                type="button"
                disabled={seeding}
                onClick={onSeedCatalog}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {seeding ? 'Publishing catalog…' : 'Publish starter catalog'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'auth', mode: 'login' })}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
              >
                Admin sign in
              </button>
            )}
          </div>
        )}
      </section>

      {/* Popular Categories */}
      {categories.length > 0 && (
        <section className="max-w-[1200px] mx-auto px-6 space-y-8">
          <div className="space-y-1">
            <h2 className="font-display text-3xl font-semibold text-[#0F172A]">Popular disciplines</h2>
            <p className="text-sm text-slate-600">Select a focus area to explore courses by difficulty and duration.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-slate-200">
            {categories.map((cat, idx) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigate({ page: 'courses', category: cat.id })}
                className="text-left py-6 pr-6 border-b border-slate-200 hover:bg-white transition-colors group"
              >
                <div className="font-mono text-xs text-slate-400 tabular-nums mb-2">
                  0{idx + 1}.
                </div>
                <div className="text-base font-semibold text-[#0F172A] group-hover:text-[#1E3A8A] transition-colors">
                  {cat.name}
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                  {cat.description}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Best-Selling Courses */}
      {bestsellers.length > 0 && (
        <section className="max-w-[1200px] mx-auto px-6 space-y-8">
          <div className="flex items-end justify-between gap-4 border-b border-slate-200 pb-4">
            <div className="space-y-1">
              <h2 className="font-display text-3xl font-semibold text-[#0F172A]">Most enrolled</h2>
              <p className="text-sm text-slate-600">Consistently chosen by engineering leads and product teams.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {bestsellers.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                enrolled={enrolledIds.has(course.id)}
                onSelect={(courseId) => onNavigate({ page: 'course-detail', courseId })}
              />
            ))}
          </div>
        </section>
      )}

      {/* Instructors Section */}
      <section className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-semibold text-[#0F172A]">Taught by practitioners</h2>
          <p className="text-sm text-slate-600">Every syllabus is written directly by engineers actively building production systems.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {(instructors.length > 0
            ? instructors
            : [
                {
                  id: 'lead-preview',
                  name: 'Arjun Mehta',
                  title: 'Principal Systems Architect',
                  bio: 'Led core platform engineering for high-throughput payment gateways processing 180M monthly transactions.',
                  avatarUrl: LEAD_INSTRUCTOR_IMAGE,
                  expertise: 'Distributed Systems, Payments',
                },
              ]
          ).map((inst) => (
            <div key={inst.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4">
              <div className="flex items-center gap-3.5">
                {inst.avatarUrl ? (
                  <img
                    src={inst.avatarUrl}
                    alt={inst.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover bg-slate-100 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-slate-900 text-white text-sm font-medium flex items-center justify-center shrink-0">
                    {getInitials(inst.name)}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0F172A] truncate">{inst.name}</div>
                  <div className="text-xs text-slate-500 truncate">{inst.title}</div>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{inst.bio}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-[1200px] mx-auto px-6 space-y-8">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-semibold text-[#0F172A]">Student outcomes</h2>
          <p className="text-sm text-slate-600">How engineers apply Kovale Academy coursework inside production teams.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((item) => (
            <blockquote
              key={item.name}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6"
            >
              <p className="text-sm text-slate-700 leading-relaxed">“{item.quote}”</p>
              <footer className="pt-4 border-t border-slate-100">
                <div className="text-sm font-semibold text-[#0F172A]">{item.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {item.role} · {item.org}
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-[820px] mx-auto px-6 space-y-8">
        <div className="space-y-1">
          <h2 className="font-display text-3xl font-semibold text-[#0F172A]">Frequently asked questions</h2>
          <p className="text-sm text-slate-600">Clear details on enrollment, payment verification, and course access.</p>
        </div>

        <div className="border-t border-slate-200 divide-y divide-slate-200">
          {FAQS.map((item, idx) => {
            const expanded = openFaq === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(expanded ? null : idx)}
                  aria-expanded={expanded}
                  className="w-full py-5 flex items-center justify-between gap-4 text-left"
                >
                  <span className="text-sm font-semibold text-[#0F172A]">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {expanded && (
                  <p className="pb-5 text-sm text-slate-600 leading-relaxed max-w-2xl">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
