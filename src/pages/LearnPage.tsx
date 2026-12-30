import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  Lock,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  fetchCourseById,
  fetchCourseLessons,
  fetchLessonContent,
  fetchUserCourseProgress,
  saveLessonProgress,
} from '../lib/firestoreApi.ts';
import type {
  AppRoute,
  Course,
  Enrollment,
  LessonContent,
  LessonMeta,
  LessonProgressRecord,
} from '../lib/types.ts';

interface LearnPageProps {
  courseId: string;
  initialLessonId?: string;
  enrollments: Enrollment[];
  onNavigate: (next: AppRoute) => void;
  onProgressUpdated: () => Promise<void>;
}

export function LearnPage({
  courseId,
  initialLessonId,
  enrollments,
  onNavigate,
  onProgressUpdated,
}: LearnPageProps) {
  const { user, isAdmin } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<LessonMeta[]>([]);
  const [activeLessonId, setActiveLessonId] = useState<string>('');
  const [content, setContent] = useState<LessonContent | null>(null);
  const [progressMap, setProgressMap] = useState<Record<string, LessonProgressRecord>>({});
  const [loading, setLoading] = useState(true);
  const [contentError, setContentError] = useState('');
  const [saving, setSaving] = useState(false);

  const enrolled = isAdmin || enrollments.some((e) => e.courseId === courseId && e.status === 'active');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([
      fetchCourseById(courseId),
      fetchCourseLessons(courseId),
      user ? fetchUserCourseProgress(user.uid, courseId) : Promise.resolve([]),
    ])
      .then(([c, l, prog]) => {
        if (!mounted) return;
        setCourse(c);
        setLessons(l);
        const map: Record<string, LessonProgressRecord> = {};
        for (const p of prog) map[p.lessonId] = p;
        setProgressMap(map);

        const preferred =
          initialLessonId && l.some((x) => x.id === initialLessonId)
            ? initialLessonId
            : l[0]?.id || '';
        setActiveLessonId(preferred);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [courseId, initialLessonId, user]);

  useEffect(() => {
    if (!activeLessonId) return;
    let mounted = true;
    setContentError('');
    setContent(null);
    fetchLessonContent(courseId, activeLessonId)
      .then((res) => {
        if (mounted) setContent(res);
      })
      .catch(() => {
        if (mounted) {
          setContentError('Access to this lecture is restricted to actively enrolled students.');
        }
      });
    return () => {
      mounted = false;
    };
  }, [courseId, activeLessonId]);

  const activeIndex = lessons.findIndex((l) => l.id === activeLessonId);
  const activeLesson = activeIndex >= 0 ? lessons[activeIndex] : null;
  const completedCount = lessons.filter((l) => progressMap[l.id]?.completed).length;
  const progressPercent = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;

  const handleToggleComplete = async () => {
    if (!user || !activeLesson || !enrolled || isAdmin) return;
    setSaving(true);
    const currentCompleted = Boolean(progressMap[activeLesson.id]?.completed);
    const nextCompleted = !currentCompleted;
    const nextCount = lessons.reduce((count, l) => {
      const done = l.id === activeLesson.id ? nextCompleted : Boolean(progressMap[l.id]?.completed);
      return count + (done ? 1 : 0);
    }, 0);

    try {
      await saveLessonProgress({
        uid: user.uid,
        courseId,
        lessonId: activeLesson.id,
        completed: nextCompleted,
        watchedSeconds: nextCompleted ? (activeLesson.durationMinutes || 1) * 60 : 0,
        completedCount: nextCount,
        totalLessons: lessons.length,
      });

      setProgressMap((prev) => ({
        ...prev,
        [activeLesson.id]: {
          id: `${user.uid}_${courseId}_${activeLesson.id}`,
          userId: user.uid,
          courseId,
          lessonId: activeLesson.id,
          completed: nextCompleted,
          watchedSeconds: nextCompleted ? (activeLesson.durationMinutes || 1) * 60 : 0,
        },
      }));
      await onProgressUpdated();
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadResource = () => {
    if (!activeLesson || !content) return;
    const filename = (content.resourceName || activeLesson.resourceName || `${activeLesson.id}_notes.txt`)
      .replace(/[^a-zA-Z0-9._-]/g, '_');
    const body = `${course?.title || 'Kovale Academy'}\n${activeLesson.order}. ${activeLesson.title}\n\n${content.notes || activeLesson.description || 'Study notes attached.'}\n`;
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="max-w-[1200px] mx-auto px-6 py-16 text-sm text-slate-500">Loading course player…</div>;
  }

  if (!enrolled && !activeLesson?.isPreview) {
    return (
      <div className="max-w-lg mx-auto px-6 py-24 text-center space-y-4">
        <Lock className="w-8 h-8 text-slate-400 mx-auto" />
        <h1 className="font-display text-3xl font-semibold text-[#0F172A]">Enrollment required</h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          Full lecture videos and downloadable resources are restricted to authorized enrolled students.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'course-detail', courseId })}
          className="px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF]"
        >
          View course details
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'dashboard', tab: 'courses' })}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-[#0F172A] shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            My courses
          </button>
          <span className="text-slate-300">|</span>
          <h1 className="text-sm font-semibold text-[#0F172A] truncate">{course?.title}</h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600 shrink-0 tabular-nums font-mono">
          <span>
            {completedCount}/{lessons.length} complete
          </span>
          <div className="w-28 h-2 bg-slate-200 rounded-full overflow-hidden">
            <div className="h-full bg-[#1E3A8A] transition-all" style={{ width: `${progressPercent}%` }} />
          </div>
          <span>{progressPercent}%</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Video Stage */}
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-slate-900 rounded-xl overflow-hidden aspect-video flex items-center justify-center">
            {contentError ? (
              <div className="text-center px-6 space-y-2 text-slate-200">
                <Lock className="w-6 h-6 mx-auto text-slate-400" />
                <p className="text-sm">{contentError}</p>
              </div>
            ) : content?.videoUrl ? (
              <video
                key={content.videoUrl + activeLessonId}
                controls
                className="w-full h-full object-contain"
                src={content.videoUrl}
              />
            ) : (
              <p className="text-sm text-slate-400">Loading lecture video…</p>
            )}
          </div>

          {activeLesson && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    Lesson {activeLesson.order} · {activeLesson.durationMinutes} min
                  </div>
                  <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
                    {activeLesson.title}
                  </h2>
                </div>

                {!isAdmin && enrolled && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleToggleComplete}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      progressMap[activeLesson.id]?.completed
                        ? 'bg-emerald-50 text-[#059669] border border-emerald-200'
                        : 'bg-[#1E3A8A] text-white hover:bg-[#1E40AF]'
                    }`}
                  >
                    {progressMap[activeLesson.id]?.completed ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Completed
                      </>
                    ) : (
                      <>
                        <Circle className="w-4 h-4" />
                        Mark complete
                      </>
                    )}
                  </button>
                )}
              </div>

              {content?.notes && (
                <div className="pt-4 border-t border-slate-100">
                  <h3 className="text-xs font-semibold text-slate-900 mb-2">Lesson notes</h3>
                  <p className="text-sm text-slate-600 whitespace-pre-line leading-relaxed">
                    {content.notes}
                  </p>
                </div>
              )}

              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handleDownloadResource}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 w-fit"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download {content?.resourceName || activeLesson.resourceName || 'lesson notes'}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => activeIndex > 0 && setActiveLessonId(lessons[activeIndex - 1].id)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={activeIndex < 0 || activeIndex >= lessons.length - 1}
                    onClick={() =>
                      activeIndex >= 0 &&
                      activeIndex < lessons.length - 1 &&
                      setActiveLessonId(lessons[activeIndex + 1].id)
                    }
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Lesson Curriculum Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-[#0F172A]">Course modules</h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {lessons.map((lesson) => {
              const selected = lesson.id === activeLessonId;
              const done = Boolean(progressMap[lesson.id]?.completed);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setActiveLessonId(lesson.id)}
                  className={`w-full text-left px-5 py-4 flex items-start gap-3 transition-colors ${
                    selected ? 'bg-slate-50' : 'hover:bg-slate-50/60'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  ) : (
                    <Circle
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        selected ? 'text-[#1E3A8A]' : 'text-slate-300'
                      }`}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm leading-snug ${
                        selected ? 'font-semibold text-[#1E3A8A]' : 'font-medium text-[#0F172A]'
                      }`}
                    >
                      {lesson.order}. {lesson.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-1 tabular-nums font-mono">
                      {lesson.durationMinutes} min
                      {lesson.hasResource ? ' · Resource' : ''}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
