"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, BookOpen, Check, ChevronDown, Clock, GraduationCap, Layers, ListChecks, Paperclip } from "lucide-react";
import { COURSES } from "../../lib/chocode/course";

export default function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [courseId, setCourseId] = useState<string | null>(null);
  const [lessonIndex, setLessonIndex] = useState(0);
  const [done, setDone] = useState<Record<number, boolean>>({});
  const [quizAnswer, setQuizAnswer] = useState<number | null>(null);
  const [openChapters, setOpenChapters] = useState<Record<number, boolean>>({ 0: true });

  useEffect(() => {
    let alive = true;
    void params.then((p) => { if (alive) setCourseId(p.id); });
    return () => { alive = false; };
  }, [params]);

  const course = COURSES.find((c) => c.id === courseId);
  const flat = course ? course.chapters.flatMap((ch, ci) => ch.lessons.map((l, li) => ({ ...l, chapter: ci, inChapter: li }))) : [];
  const current = flat[lessonIndex];
  const doneCount = Object.values(done).filter(Boolean).length;
  const progress = flat.length === 0 ? 0 : Math.round((doneCount / flat.length) * 100);

  if (courseId === null) return <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6"><div className="chocode-card animate-pulse p-10">Đang tải…</div></main>;
  if (!course) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className="chocode-card p-10 text-center">
          <h1 className="text-2xl font-black text-[var(--foreground)]">Không tìm thấy khoá học</h1>
          <Link href="/courses" className="chocode-btn mt-6">Quay lại khoá học</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[var(--muted)]">
        <Link href="/" className="hover:text-[var(--primary)]">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <Link href="/courses" className="hover:text-[var(--primary)]">Khoá học</Link>
        <span aria-hidden="true">/</span>
        <span className="min-w-0 truncate text-[var(--foreground)]">{course.title}</span>
      </nav>
      <Link href="/courses" className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--primary)] hover:underline"><ArrowLeft size={16} /> Quay lại khoá học</Link>

      <header>
        <h1 className="text-2xl font-black text-[var(--foreground)] sm:text-3xl">{course.title}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-[var(--muted)]">
          <span className="inline-flex items-center gap-1.5"><Layers size={15} /> {course.sessionsCount} bài học</span>
          <span className="inline-flex items-center gap-1.5"><Clock size={15} /> {course.estimatedDuration}</span>
          <span className="inline-flex items-center gap-1.5"><GraduationCap size={15} /> {course.requiredLevel}</span>
        </p>
      </header>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-[var(--secondary)] ring-1 ring-[var(--card-ring)]">
            {current?.videoUrl ? (
              <iframe src={current.videoUrl} title={current.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full" />
            ) : (
              <Image src={course.coverUrl} alt={course.title} fill sizes="(max-width: 1024px) 100vw, 60vw" className="object-cover" />
            )}
          </div>

          {current && (
            <section className="chocode-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-black text-[var(--foreground)]">{current.title}</h2>
                <span className="rounded-full bg-[var(--primary-light)] px-2.5 py-1 text-[11px] font-black text-[var(--primary)]">Xem thử</span>
              </div>
              <button
                type="button"
                onClick={() => setDone((d) => ({ ...d, [lessonIndex]: !d[lessonIndex] }))}
                className="chocode-btn mt-4 text-sm"
              >
                <Check size={16} /> {done[lessonIndex] ? "Đã hoàn thành — bấm để bỏ đánh dấu" : "Đánh dấu hoàn thành"}
              </button>

              <h3 className="mt-6 flex items-center gap-2 text-base font-black text-[var(--foreground)]"><ListChecks size={17} /> Bài tập tự luyện</h3>
              <ol className="mt-3 list-inside list-decimal space-y-2 text-sm font-semibold leading-6 text-[var(--muted)]">
                <li>Xem hết video bài học và ghi chú các bước chính.</li>
                <li>Làm lại workflow trong bài trên tài khoản n8n của bạn.</li>
                <li>Chạy thử workflow và kiểm tra kết quả đầu ra.</li>
                <li>Lưu workflow và chụp lại kết quả để đối chiếu.</li>
                <li>Ôn lại các lỗi thường gặp trong phần ghi chú bài học.</li>
              </ol>

              <h3 className="mt-6 flex items-center gap-2 text-base font-black text-[var(--foreground)]"><Paperclip size={17} /> Tài liệu đính kèm</h3>
              <p className="mt-2 text-sm text-[var(--muted)]">Không có tài liệu đính kèm cho bài học này.</p>

              <h3 className="mt-6 text-base font-black text-[var(--foreground)]">Quiz — Kiểm tra nhanh</h3>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">n8n dùng để làm gì?</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {["Tự động hoá quy trình bằng workflow kéo-thả", "Chỉnh sửa video chuyên nghiệp", "Thiết kế giao diện website", "Quản lý cơ sở dữ liệu quan hệ"].map((opt, i) => (
                  <button key={opt} type="button" onClick={() => setQuizAnswer(i)} aria-pressed={quizAnswer === i} className={`rounded-xl border p-3 text-left text-sm font-bold transition ${quizAnswer === i ? "border-[var(--primary)] bg-[var(--primary-light)]" : "border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--background)]"}`}>{opt}</button>
                ))}
              </div>
              <button type="button" disabled={quizAnswer === null} className="chocode-btn mt-4 text-sm disabled:opacity-50">Nộp bài</button>
              {quizAnswer !== null && (
                <p className={`mt-3 text-sm font-bold ${quizAnswer === 0 ? "text-emerald-600" : "text-[var(--danger)]"}`}>
                  {quizAnswer === 0 ? "Chính xác! n8n là công cụ tự động hoá workflow." : "Chưa đúng — đáp án đúng là “Tự động hoá quy trình bằng workflow kéo-thả”."}
                </p>
              )}
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="chocode-card p-5">
            <h2 className="text-base font-black text-[var(--foreground)]">Tiến trình học {progress}%</h2>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[var(--secondary)]"><div className="h-full rounded-full bg-[var(--primary)] transition-all" style={{ width: `${progress}%` }} /></div>
            <p className="mt-2 text-sm font-semibold text-[var(--muted)]">Đã hoàn thành {doneCount}/{flat.length} bài học</p>
          </div>
          <div className="chocode-card overflow-hidden">
            <h2 className="flex items-center gap-2 border-b border-[var(--border-strong)] p-4 text-base font-black text-[var(--foreground)]"><BookOpen size={17} /> Mục lục chương</h2>
            {course.chapters.map((ch, ci) => {
              const open = openChapters[ci] !== false;
              const start = course.chapters.slice(0, ci).reduce((n, c) => n + c.lessons.length, 0);
              return (
                <div key={ch.title} className="border-b border-[var(--border-strong)] last:border-b-0">
                  <button type="button" onClick={() => setOpenChapters((s) => ({ ...s, [ci]: !open }))} aria-expanded={open} className="flex w-full items-center justify-between gap-3 p-4 text-left">
                    <span className="text-sm font-black text-[var(--foreground)]">{ch.title} <span className="font-bold text-[var(--muted)]">({ch.lessons.length} bài)</span></span>
                    <ChevronDown size={16} className={`shrink-0 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`} />
                  </button>
                  {open && (
                    <ol className="border-t border-[var(--border-strong)]">
                      {ch.lessons.map((l, li) => {
                        const gi = start + li;
                        const active = gi === lessonIndex;
                        return (
                          <li key={l.title}>
                            <button type="button" onClick={() => setLessonIndex(gi)} aria-current={active ? "true" : undefined} className={`flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm ${active ? "bg-[var(--primary-light)] font-black" : "font-semibold hover:bg-[var(--background)]"}`}>
                              <span className={`grid size-5 shrink-0 place-items-center rounded-full ${done[gi] ? "bg-emerald-500 text-white" : "bg-[var(--secondary)] text-[var(--muted)]"}`}>{done[gi] ? <Check size={12} strokeWidth={3} /> : <span className="text-[10px]">{gi + 1}</span>}</span>
                              <span className="min-w-0 flex-1 truncate">{l.title}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </main>
  );
}
