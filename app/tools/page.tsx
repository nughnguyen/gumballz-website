"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Code2, Database, Globe, Laptop, Play, Search, Terminal, Wrench, X } from "lucide-react";
import { TOOLS, stripMarkdown, toolCategoryLabel, toolSafetyLabel, type ChocodeTool } from "../lib/chocode/tools";

const ICONS: Record<string, typeof Globe> = { Globe, Wrench, Code2, Play, Terminal, Database, Laptop, x: X };

function ToolIcon({ name }: { name: string }) {
  const Icon = ICONS[name] || Globe;
  return <Icon size={22} />;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

const PAGE_SIZE = 6;

export default function ToolsPage() {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [page, setPage] = useState(1);

  const pills = useMemo(() => {
    const seen: string[] = [];
    for (const t of TOOLS) {
      const key = t.category ?? "other";
      if (!seen.includes(key)) seen.push(key);
    }
    return seen;
  }, []);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return TOOLS.filter((t) => {
      if (category !== "all" && (t.category ?? "other") !== category) return false;
      if (!query) return true;
      return `${t.name} ${t.excerpt}`.toLowerCase().includes(query);
    });
  }, [q, category]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function pick(cat: string) {
    setCategory(cat);
    setPage(1);
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[var(--muted)]">
        <Link href="/" className="hover:text-[var(--primary)]">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--foreground)]">Thư viện Tool</span>
      </nav>

      <header>
        <h1 className="text-3xl font-black text-[var(--foreground)] sm:text-4xl">Thư viện Tool</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">Tổng hợp các công cụ tự động hóa, extension trình duyệt, script tiện ích chất lượng cao, hoàn toàn miễn phí. Đã quét virus trước khi đăng.</p>
      </header>

      <section aria-label="GumballZ Voice Studio" className="night-sky relative overflow-hidden rounded-2xl px-5 py-6 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)] sm:px-6">
        <div className="relative">
          <h2 className="text-xl font-black text-white">GumballZ Voice Studio và 84+ giọng đọc AI</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80">Thư viện giọng đọc AI đa dạng vùng miền (Bắc - Trung - Nam), nghe thử âm thanh trực tiếp và kết nối Google Colab GPU 24/7.</p>
          <button type="button" onClick={() => pick("voice")} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-black text-[#0b2a6b] transition hover:bg-white/90">Khám phá Studio <ArrowRight size={16} /></button>
        </div>
      </section>

      <section aria-label="Tìm kiếm và lọc tool" className="space-y-4">
        <label className="relative block w-full">
          <span className="sr-only">Tìm kiếm phần mềm</span>
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} type="search" placeholder="Tìm kiếm phần mềm..." className="chocode-field !w-full !pl-9" />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo danh mục">
          <button type="button" onClick={() => pick("all")} aria-pressed={category === "all"} className={`rounded-full px-3.5 py-2 text-sm font-bold transition ${category === "all" ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--background)]"}`}>Tất cả phần mềm</button>
          {pills.map((key) => (
            <button key={key} type="button" onClick={() => pick(key)} aria-pressed={category === key} className={`rounded-full px-3.5 py-2 text-sm font-bold transition ${category === key ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--background)]"}`}>{toolCategoryLabel(key === "other" ? null : key)}</button>
          ))}
        </div>
        <p className="text-sm font-semibold text-[var(--muted)]">Hiển thị {filtered.length} trên {TOOLS.length} phần mềm</p>
      </section>

      {pageItems.length === 0 ? (
        <div className="chocode-card p-10 text-center text-sm font-semibold text-[var(--muted)]">Không tìm thấy phần mềm nào phù hợp.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pageItems.map((t: ChocodeTool) => (
            <article key={t.id} className="chocode-card flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><ToolIcon name={t.icon} /></span>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-black ${toolSafetyLabel(t) === "Đang quét" ? "bg-amber-500/10 text-amber-600" : "bg-[var(--secondary)] text-[var(--muted)]"}`}>{toolSafetyLabel(t)}</span>
              </div>
              <h2 className="mt-3 text-lg font-black leading-6 text-[var(--foreground)]">{t.name}</h2>
              <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-[var(--muted)]">{stripMarkdown(t.excerpt)}</p>
              <p className="mt-3 text-xs font-bold text-[var(--muted)]">{toolCategoryLabel(t.category)} • {formatDate(t.createdAt)}</p>
              <Link href={`/tools/${t.id}`} className="mt-3 inline-flex items-center gap-1 text-sm font-black text-[var(--primary)] hover:underline">Xem chi tiết <ArrowRight size={15} /></Link>
            </article>
          ))}
        </div>
      )}

      {pageCount > 1 && (
        <nav aria-label="Phân trang" className="flex items-center justify-center gap-2">
          <button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-sm font-bold disabled:opacity-40"><ChevronLeft size={15} /> Trước</button>
          {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" onClick={() => setPage(n)} aria-current={n === safePage ? "page" : undefined} className={`grid size-10 place-items-center rounded-xl border text-sm font-black ${n === safePage ? "border-[var(--primary)] bg-[var(--primary)] text-white" : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--background)]"}`}>{n}</button>
          ))}
          <button type="button" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)} className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-sm font-bold disabled:opacity-40">Sau <ChevronRight size={15} /></button>
        </nav>
      )}
    </main>
  );
}
