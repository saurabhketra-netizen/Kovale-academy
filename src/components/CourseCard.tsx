import { formatCurrency, formatDiscountPercent } from '../lib/format.ts';
import type { Course } from '../lib/types.ts';
import { MediaCover } from './MediaCover.tsx';

interface CourseCardProps {
  course: Course;
  onSelect: (courseId: string) => void;
  enrolled?: boolean;
}

export function CourseCard({ course, onSelect, enrolled }: CourseCardProps) {
  const discountPct = formatDiscountPercent(course.priceInr, course.discountPriceInr);

  return (
    <article
      onClick={() => onSelect(course.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(course.id);
        }
      }}
      tabIndex={0}
      role="button"
      className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col cursor-pointer transition-colors duration-150 hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
    >
      <MediaCover
        src={course.thumbnailUrl}
        alt={course.title}
        title={course.title}
        category={course.categoryName}
        aspectClass="aspect-[4/3]"
      />

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="space-y-2">
          {/* Zero-pill quiet unboxed metadata */}
          <div className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap">
            <span>{course.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{course.level}</span>
            {course.bestseller && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#1E3A8A] font-medium">Bestseller</span>
              </>
            )}
          </div>

          <h3 className="text-base font-semibold text-[#0F172A] leading-snug line-clamp-2 group-hover:text-[#1E3A8A] transition-colors">
            {course.title}
          </h3>

          <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
            {course.subtitle || course.description}
          </p>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="truncate">{course.instructorName}</span>
            <span className="tabular-nums font-mono shrink-0 ml-2">{course.durationLabel}</span>
          </div>

          <div className="flex items-baseline justify-between gap-2">
            {enrolled ? (
              <span className="text-xs font-semibold text-[#059669]">Enrolled · Continue learning</span>
            ) : (
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-base font-semibold text-[#0F172A] font-mono">
                  {formatCurrency(course.discountPriceInr)}
                </span>
                {discountPct > 0 && (
                  <>
                    <span className="text-xs text-slate-400 line-through font-mono">
                      {formatCurrency(course.priceInr)}
                    </span>
                    <span className="text-xs text-[#059669] font-medium">
                      {discountPct}% off
                    </span>
                  </>
                )}
              </div>
            )}

            {typeof course.ratingAvg === 'number' && (
              <span className="text-xs text-slate-600 tabular-nums font-mono">
                {course.ratingAvg.toFixed(1)}/5
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
