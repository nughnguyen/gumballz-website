"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Download,
  GraduationCap,
  ListChecks,
  Paperclip,
  Play,
} from "lucide-react";
import { COURSES, type ChocodeCourse } from "../../lib/chocode/course";
import { t, tf, useLang } from "../../components/language";

// Thẻ gốc Chocode (/courses/[id], chunk page-ed6e4be452aeb05c):
// rounded-2xl bg-surface shadow-card ring-1 ring-card.
// shadow-card / ring-card chưa có trong globals.css nên dùng token sẵn có:
// --elevation-card và --color-card-ring.
const CARD =
  "rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-card-ring";
const CHIP_SUCCESS =
  "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium bg-success-bg text-success";

// Trình phát video gốc Chocode: YouTube -> embed, Loom -> embed,
// Vimeo -> player, còn lại -> <video controls controlsList="nodownload">.
function LessonVideo({ videoUrl, title }: { videoUrl: string; title: string }) {
  const yt = videoUrl.match(
    /(?:youtube\.com\/(?:[^/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?/\s]{11})/,
  );
  if (yt) {
    return (
      <iframe
        src={`https://www.youtube.com/embed/${yt[1]}?rel=0&modestbranding=1`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="absolute inset-0 h-full w-full rounded-xl"
      />
    );
  }
  if (videoUrl.includes("loom.com/share/")) {
    const id = videoUrl.split("loom.com/share/").pop()?.split("?")[0];
    return (
      <iframe
        src={`https://www.loom.com/embed/${id}?hide_owner=true&hide_share=true`}
        title={title}
        allowFullScreen
        className="absolute inset-0 h-full w-full rounded-xl"
      />
    );
  }
  if (videoUrl.includes("vimeo.com/")) {
    const id = videoUrl.split("vimeo.com/").pop()?.split("?")[0];
    return (
      <iframe
        src={`https://player.vimeo.com/video/${id}`}
        title={title}
        allowFullScreen
        className="absolute inset-0 h-full w-full rounded-xl"
      />
    );
  }
  return (
    <video
      src={videoUrl}
      title={title}
      controls
      controlsList="nodownload"
      className="absolute inset-0 h-full w-full rounded-xl bg-black object-contain"
    />
  );
}

export default function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const lang = useLang();
  const [courseId, setCourseId] = useState<string | null>(null);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [done, setDone] = useState<Record<number, boolean>>({});
  // Đọc khoá học từ CMS (admin thêm/sửa ở /admin/content); lỗi/trống thì
  // fallback dữ liệu cứng — nếu không, khoá học mới thêm ở admin sẽ 404 ở đây.
  const [cmsCourses, setCmsCourses] = useState<ChocodeCourse[] | null>(null);
  useEffect(() => {
    let alive = true;
    void fetch("/api/cms?keys=cms_courses", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const list = (d?.settings?.cms_courses as { courses?: unknown } | undefined)?.courses;
        if (alive && Array.isArray(list) && list.length > 0) setCmsCourses(list as ChocodeCourse[]);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    void params.then((p) => {
      if (alive) setCourseId(p.id);
    });
    return () => {
      alive = false;
    };
  }, [params]);

  const course = (cmsCourses ?? COURSES).find((c) => c.id === courseId);
  const flat = course ? course.chapters.flatMap((ch) => ch.lessons) : [];
  const current = flat[lessonIndex];
  const nextLesson = flat[lessonIndex + 1];
  const isDone = !!done[lessonIndex];
  const downloadName = current?.downloadUrl
    ? decodeURIComponent(current.downloadUrl.split("/").pop()?.split("?")[0] || "") || t(lang, "course.downloadFile")
    : "";
  const doneCount = Object.values(done).filter(Boolean).length;
  const progress = flat.length === 0 ? 0 : Math.round((doneCount / flat.length) * 100);

  const markComplete = () => {
    if (!current || isDone) return;
    setDone((d) => ({ ...d, [lessonIndex]: true }));
    if (nextLesson) setLessonIndex(lessonIndex + 1);
  };

  if (courseId === null) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className="flex flex-col gap-6" role="status" aria-label={t(lang, "course.loadingLabel")}>
          <div>
            <div className="h-4 w-36 animate-pulse rounded-lg bg-skeleton" />
            <div className="mt-3 h-6 w-2/3 animate-pulse rounded-lg bg-skeleton" />
            <div className="mt-2 h-4 w-40 animate-pulse rounded-lg bg-skeleton" />
          </div>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="flex flex-col gap-4 lg:col-span-2">
              <div className="aspect-video w-full animate-pulse rounded-2xl bg-skeleton" />
              <div className={`${CARD} p-4 sm:p-5`}>
                <div className="h-5 w-1/2 animate-pulse rounded-lg bg-skeleton" />
                <div className="mt-3 h-4 w-32 animate-pulse rounded-lg bg-skeleton" />
              </div>
            </div>
            <div className={`${CARD} p-4 sm:p-5`}>
              <div className="h-4 w-full animate-pulse rounded-lg bg-skeleton" />
              <div className="mt-3 h-1.5 w-full animate-pulse rounded-full bg-skeleton" />
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="mt-3 h-8 w-full animate-pulse rounded-lg bg-skeleton" />
              ))}
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (!course) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className={`${CARD} mx-auto flex w-full max-w-md flex-col items-center gap-3 p-6 text-center`}>
          <p className="text-sm text-muted">{t(lang, "course.notFound")}</p>
          <Link href="/courses" className="chocode-btn-secondary">
            {t(lang, "course.backToLibrary")}
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <div className="flex flex-col gap-6">
        <div className="min-w-0">
          <Link
            href="/courses"
            className="inline-flex h-8 items-center gap-1.5 text-sm font-medium text-muted outline-none transition-colors hover:text-foreground"
          >
            <ArrowLeft size={16} aria-hidden="true" /> {t(lang, "course.backToLibrary")}
          </Link>
          <h1 className="mt-1 break-words text-xl font-semibold text-foreground [text-wrap:pretty]">
            {course.title}
          </h1>
          <p className="mt-1 text-sm tabular-nums text-muted">
            {tf(lang, "course.meta", { n: flat.length || course.sessionsCount, duration: course.estimatedDuration })}
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-3">
          <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
            {current ? (
              <>
                <div
                  className={`relative aspect-video w-full overflow-hidden rounded-xl ${
                    current.videoUrl ? "bg-black" : "bg-secondary"
                  }`}
                >
                  {current.videoUrl ? (
                    <LessonVideo videoUrl={current.videoUrl} title={current.title} />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center text-muted">
                      <Play className="size-6" aria-hidden="true" />
                      <p className="text-sm">{t(lang, "course.noVideo")}</p>
                    </div>
                  )}
                </div>

                <div
                  className={`${CARD} flex flex-col items-start justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5`}
                >
                  <div className="min-w-0">
                    <h2 className="break-words text-lg font-semibold text-foreground">
                      {current.title}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-2 empty:hidden">
                      <span className={CHIP_SUCCESS}>{t(lang, "course.preview")}</span>
                    </div>
                  </div>
                  <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                    {current.downloadUrl ? (
                      <a
                        href={current.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-button-hover active:scale-[0.98] sm:w-auto md:h-10"
                      >
                        <Download className="size-4" aria-hidden="true" /> {t(lang, "course.downloadFile")}
                      </a>
                    ) : current.videoUrl && !/youtube|youtu\.be|vimeo\.com|loom\.com/i.test(current.videoUrl) ? (
                      <a
                        href={current.videoUrl}
                        download
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-button-hover active:scale-[0.98] sm:w-auto md:h-10"
                      >
                        <Download className="size-4" aria-hidden="true" /> {t(lang, "course.downloadVideo")}
                      </a>
                    ) : null}
                    {isDone && nextLesson && (
                      <button
                        type="button"
                        onClick={() => setLessonIndex(lessonIndex + 1)}
                        className="inline-flex h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary-hover active:scale-[0.98] sm:w-auto md:h-10"
                      >
                        {t(lang, "course.nextLesson")}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isDone}
                      onClick={markComplete}
                      className={`inline-flex h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-medium outline-none transition-colors active:scale-[0.98] disabled:pointer-events-none sm:w-auto md:h-10 ${
                        isDone
                          ? "border border-border-strong bg-surface text-foreground hover:bg-button-hover disabled:opacity-100"
                          : "bg-primary text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
                      }`}
                    >
                      {isDone ? (
                        <>
                          <Check className="size-4 text-success" aria-hidden="true" /> {t(lang, "course.completed")}
                        </>
                      ) : (
                        t(lang, "course.markComplete")
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
                  <div className="flex min-w-0 flex-col gap-4">
                    <div className={`${CARD} min-w-0 p-4 sm:p-5`}>
                      <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                        <ListChecks className="size-5 shrink-0 text-muted" aria-hidden="true" />
                        {t(lang, "course.exercises")}
                      </h3>
                      <p className="mt-3 text-sm text-muted">
                        {t(lang, "course.noExercises")}
                      </p>
                    </div>
                    <div className={`${CARD} min-w-0 p-4 sm:p-5`}>
                      <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                        <Paperclip className="size-5 shrink-0 text-muted" aria-hidden="true" />
                        {t(lang, "course.attachments")}
                      </h3>
                      {current?.downloadUrl ? (
                        <a href={current.downloadUrl} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-2 rounded-xl border border-border-strong bg-background p-3 text-sm font-medium text-foreground outline-none transition-colors hover:bg-item-hover">
                          <Download className="size-4 shrink-0 text-primary" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate">{downloadName}</span>
                          <span className="shrink-0 text-xs font-bold text-primary">{t(lang, "course.downloadLesson")}</span>
                        </a>
                      ) : (
                        <p className="mt-3 text-sm text-muted">{t(lang, "course.noAttachments")}</p>
                      )}
                    </div>
                  </div>
                  <div className={`${CARD} min-w-0 p-4 sm:p-5`}>
                    <h3 className="flex items-center gap-2 text-base font-semibold text-foreground">
                      <ClipboardList className="size-5 shrink-0 text-muted" aria-hidden="true" />
                      {t(lang, "course.quiz")}
                    </h3>
                    <p className="mt-3 text-sm text-muted">
                      {t(lang, "course.noQuiz")}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div
                className={`${CARD} flex min-h-80 flex-col items-center justify-center px-4 py-10 text-center sm:px-6`}
              >
                <span className="grid size-12 place-items-center rounded-xl bg-background text-muted">
                  <GraduationCap className="size-6" aria-hidden="true" />
                </span>
                <h2 className="mt-4 text-base font-semibold text-foreground">
                  {t(lang, "course.welcomeTitle")}
                </h2>
                <p className="mt-1 max-w-sm text-sm text-muted">
                  {t(lang, "course.welcomeDesc")}
                </p>
              </div>
            )}
          </div>

          <aside
            className={`${CARD} flex min-w-0 flex-col lg:sticky lg:top-20 lg:max-h-[calc(100vh-6.5rem)]`}
          >
            <div className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-foreground">{t(lang, "course.progress")}</span>
                <span className="tabular-nums text-muted">{progress}%</span>
              </div>
              <div
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                aria-label={t(lang, "course.progress")}
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
            <div className="flex min-h-0 flex-col gap-4 border-t border-border-strong p-2 lg:overflow-y-auto">
              {flat.length === 0 && (
                <p className="px-3 py-4 text-sm text-muted">
                  {t(lang, "course.noLessons")}
                </p>
              )}
              {course.chapters.map((ch, ci) => {
                if (ch.lessons.length === 0) return null;
                const start = course.chapters
                  .slice(0, ci)
                  .reduce((n, c) => n + c.lessons.length, 0);
                return (
                  <div key={ch.title} className="flex min-w-0 flex-col gap-1">
                    <h3 className="break-words px-3 pb-1 pt-2 text-xs font-medium text-muted">
                      {ch.title}
                    </h3>
                    <ul className="flex flex-col gap-1">
                      {ch.lessons.map((l, li) => {
                        const gi = start + li;
                        const active = gi === lessonIndex;
                        const completed = !!done[gi];
                        return (
                          <li key={l.title}>
                            <button
                              type="button"
                              aria-current={active ? "true" : undefined}
                              onClick={() => setLessonIndex(gi)}
                              className={`flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-sm outline-none transition-colors ${
                                active
                                  ? "bg-primary-light font-medium text-primary"
                                  : "text-foreground hover:bg-item-hover"
                              }`}
                            >
                              {completed ? (
                                <Check
                                  className="size-4 shrink-0 text-success"
                                  aria-label={t(lang, "course.completed")}
                                />
                              ) : (
                                <Play
                                  className={`size-4 shrink-0 ${active ? "" : "text-muted"}`}
                                  aria-hidden="true"
                                />
                              )}
                              <span className="min-w-0 flex-1 truncate">{l.title}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
