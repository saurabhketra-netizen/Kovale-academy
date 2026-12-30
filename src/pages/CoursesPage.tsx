import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CourseCard } from '../components/CourseCard.tsx';
import type { AppRoute, Category, Course, Enrollment } from '../lib/types.ts';

interface CoursesPageProps {
  courses: Course[];
  categories: Category[];
  enrollments: Enrollment[];
  initialCategory?: string;
  initialQuery?: string;
  loading: boolean;
  onNavigate: (next: AppRoute) => void;
}

export function CoursesPage({
  courses,
  categories,
  enrollments,
  initialCategory = 'all',
  initialQuery = '',
  loading,
  onNavigate,
}: CoursesPageProps) {
  const [search, setSearch] = useState(initialQuery);
  const [categoryId, setCategoryId] = useState(initialCategory || 'all');
  const [level, setLevel] = useState<'all' | 'Beginner' | 'Intermediate' | 'Advanced'>('all');
  const [sort, setSort] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  const enrolledIds = useMemo(() => new Set(enrollments.map((e) => e.courseId)), [enrollments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses
      .filter((c) => {
        if (categoryId !== 'all' && c.categoryId !== categoryId) return false;
        if (level !== 'all' && c.level !== level) return false;
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.categoryName.toLowerCase().includes(q) ||
          c.instructorName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sort === 'price-asc') return a.discountPriceInr - b.discountPriceInr;
        if (sort === 'price-desc') return b.discountPriceInr - a.discountPriceInr;
        if (sort === 'rating') return (b.ratingAvg || 0) - (a.ratingAvg || 0);
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.enrollmentCount || 0) - (a.enrollmentCount || 0);
      });
  }, [courses, search, categoryId, level, sort]);

  return (
    <div className="max-w-[1200px] mx-auto px-6 py-12 space-y-8">
      <div className="space-y-2 border-b border-slate-200 pb-6">
        <h1 className="font-display text-4xl font-semibold text-[#0F172A]">Course catalog</h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Filter by discipline, technical depth, or instructor. Every course includes structured video modules and downloadable reference notes.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by title, topic, or instructor…"
              aria-label="Filter courses"
              className="w-full h-10 pl-10 pr-4 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
            />
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as typeof level)}
              aria-label="Filter by level"
              className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-[#1E3A8A]"
            >
              <option value="all">All levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              aria-label="Sort courses"
              className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-[#1E3A8A]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="rating">Sort: Highest rated</option>
              <option value="price-asc">Sort: Price low to high</option>
              <option value="price-desc">Sort: Price high to low</option>
            </select>
          </div>
        </div>

        {/* Interactive category filter segmented bar */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          <button
            type="button"
            onClick={() => setCategoryId('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              categoryId === 'all'
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            All disciplines
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryId(cat.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                categoryId === cat.id
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="text-xs text-slate-500 tabular-nums">
        Showing {filtered.length} {filtered.length === 1 ? 'course' : 'courses'}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
          ))}
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              enrolled={enrolledIds.has(course.id)}
              onSelect={(courseId) => onNavigate({ page: 'course-detail', courseId })}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-medium text-[#0F172A]">No courses match your filters</p>
          <p className="text-sm text-slate-600">Try clearing the search query or selecting another discipline.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategoryId('all');
              setLevel('all');
            }}
            className="mt-2 px-4 py-2 text-xs font-medium text-[#1E3A8A] border border-slate-300 rounded-lg hover:bg-slate-50"
          >
            Reset filters
          </button>
        </div>
      )}
    </div>
  );
}
