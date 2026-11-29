import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock, GraduationCap, Layers } from "lucide-react";
import { COURSES } from "../lib/chocode/course";

export default function CoursesPage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[var(--muted)]">
        <Link href="/" className="hover:text-[var(--primary)]">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--foreground)]">Khoá học</span>
      </nav>

      <header>
        <h1 className="text-3xl font-black text-[var(--foreground)] sm:text-4xl">Khoá học</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Khoá học lập trình thực chiến — học theo từng bài, làm bài tập và quiz để nắm chắc kiến thức.</p>
        <p className="mt-2 text-sm font-semibold text-[var(--muted)]">Khoá học trả phí hoặc giới hạn. Liên hệ Admin để cấp quyền.</p>
      </header>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {COURSES.map((c) => (
          <article key={c.id} className="chocode-card flex flex-col overflow-hidden">
            <Link href={`/courses/${c.id}`} className="relative block aspect-[16/9] overflow-hidden bg-[var(--secondary)]">
              <Image src={c.coverUrl} alt={c.title} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
            </Link>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full bg-[var(--primary-light)] px-2.5 py-1 text-[11px] font-black text-[var(--primary)]">{c.requiredLevel}</span>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-black text-emerald-600">Miễn phí</span>
              </div>
              <h2 className="mt-3 text-lg font-black leading-6 text-[var(--foreground)]">{c.title}</h2>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-[var(--muted)]">
                <span className="inline-flex items-center gap-1.5"><Layers size={15} /> {c.sessionsCount} bài học</span>
                <span className="inline-flex items-center gap-1.5"><Clock size={15} /> {c.estimatedDuration}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {c.tags.map((t) => (
                  <span key={t} className="rounded-full bg-[var(--secondary)] px-2 py-0.5 text-[11px] font-bold text-[var(--muted)]">{t}</span>
                ))}
              </div>
              <Link href={`/courses/${c.id}`} className="chocode-btn mt-4 w-full justify-center text-sm"><GraduationCap size={16} /> Xem khoá học <ArrowRight size={15} /></Link>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
