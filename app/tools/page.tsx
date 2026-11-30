"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CircleAlert, Code2, Database, Globe, Laptop, Library, Mic, Play, Search, Terminal, Wrench, X } from "lucide-react";
import { TOOLS, TOOL_CATEGORY_LABELS, stripMarkdown, toolCategoryLabel, toolSafetyLabel, type ChocodeTool } from "../lib/chocode/tools";
import { fetchCmsSettings, type CmsTool } from "@/app/lib/cms";
import { t, tf, tOr, useLang, type Lang } from "../components/language";

const ICONS: Record<string, typeof Globe> = { Globe, Wrench, Code2, Play, Terminal, Database, Laptop, x: X };

function ToolIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = ICONS[name] || Globe;
  return <Icon size={size} />;
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

// Card gốc Chocode (chunk 4384, module 64608):
// rounded-2xl bg-surface shadow-card ring-1 ring-card, hoverable thì thêm hover:shadow-card-hover.
// Repo chưa có token shadow-card/ring-card nên dùng shadow-[var(--elevation-card)]
// và ring-card-ring (map từ --color-card-ring trong globals.css).
const CARD = "rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-card-ring transition-shadow duration-200";
const CARD_HOVERABLE = `${CARD} hover:shadow-[var(--elevation-card-hover)]`;

const BADGE = "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium";

function safetyBadgeClass(label: string): string {
  if (label === "An toàn") return "bg-success-bg text-success";
  if (label === "Đang quét") return "bg-warning-bg text-warning";
  if (label === "Không an toàn") return "bg-error-bg text-error";
  return "bg-neutral-bg text-neutral";
}

function EmptyState({ icon: Icon, title, subtitle }: { icon: typeof Library; title: string; subtitle?: string }) {
  return (
    <div className={`${CARD} flex flex-col items-center justify-center px-6 py-10 text-center`}>
      <div className="mb-4 grid size-12 place-items-center rounded-xl bg-background text-muted">
        <Icon size={24} />
      </div>
      <h3 className="mb-1 text-base font-semibold text-foreground">{title}</h3>
      {subtitle ? <p className="mb-4 max-w-[45ch] text-sm text-muted">{subtitle}</p> : null}
    </div>
  );
}

// Nhãn danh mục/an toàn nằm trong lib (không sửa lib): dịch tại chỗ hiển thị.
function catLabel(lang: Lang, category: string | null): string {
  if (!category) return t(lang, "tools.cat.other");
  return tOr(lang, `tools.cat.${category.toLowerCase()}`, toolCategoryLabel(category));
}
function safetyLabelText(lang: Lang, tool: ChocodeTool): string {
  const s = toolSafetyLabel(tool);
  if (s === "An toàn") return t(lang, "tools.safety.safe");
  if (s === "Đang quét") return t(lang, "tools.safety.scanning");
  if (s === "Không an toàn") return t(lang, "tools.safety.unsafe");
  if (s === "Chưa quét") return t(lang, "tools.safety.notScanned");
  return s;
}

const PAGE_SIZE = 6;

export default function ToolsPage() {
  const lang = useLang();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [page, setPage] = useState(1);
  // Nguồn dữ liệu: CMS (cms_tools), lỗi/trống → fallback dữ liệu cứng TOOLS.
  const [tools, setTools] = useState<ChocodeTool[]>(TOOLS);

  useEffect(() => {
    let active = true;
    void fetchCmsSettings(["cms_tools"])
      .then((settings) => {
        if (!active) return;
        const raw = settings["cms_tools"] as { tools?: unknown } | undefined;
        if (raw && Array.isArray(raw.tools)) {
          setTools((raw.tools as CmsTool[]).filter((t) => !t.hidden));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Thứ tự pill theo gốc: các key trong bảng label có tool thì xếp theo thứ tự
  // bảng label trước, key lạ (nếu có) xếp sau.
  const pills = useMemo(() => {
    const present = new Set(tools.map((t) => (t.category ?? "other").toLowerCase()));
    const ordered = Object.keys(TOOL_CATEGORY_LABELS).filter((k) => present.has(k));
    for (const k of present) if (!ordered.includes(k)) ordered.push(k);
    return ordered;
  }, [tools]);

  // Tool TTS (studio) để nút "Khám phá Studio" trỏ tới — gốc trỏ /tools/tts.
  const ttsTool = useMemo(() => tools.find((t) => (t.category ?? "").toLowerCase() === "tts"), [tools]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return tools.filter((t) => {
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
    <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-6">
        <p className="max-w-3xl text-sm text-muted [text-wrap:pretty]">{t(lang, "tools.intro")}</p>

        <div className={`${CARD} flex flex-col gap-4 p-4 sm:p-5 md:flex-row md:items-center`}>
          <div className="flex min-w-0 flex-1 items-start gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-light text-primary">
              <Mic size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-semibold text-foreground">{t(lang, "tools.studioTitle")}</h2>
              <p className="mt-1 text-sm text-muted [text-wrap:pretty]">{t(lang, "tools.studioDesc")}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
            <Link href={ttsTool ? `/tools/${ttsTool.id}` : "/tools"} className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary-hover">
              {t(lang, "tools.studioCta")} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
            <label className="relative block min-w-0 flex-1 sm:max-w-md">
              <span className="sr-only">{t(lang, "tools.searchSr")}</span>
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
                type="text"
                placeholder={t(lang, "tools.searchPh")}
                className="h-11 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-3 text-base text-foreground outline-none transition-shadow placeholder:text-muted focus:border-border-focus focus:ring-2 focus:ring-ring-focus md:h-10 md:text-sm"
              />
            </label>
            <p className="shrink-0 text-sm tabular-nums text-muted">{tf(lang, "tools.showing", { a: filtered.length, b: tools.length })}</p>
          </div>
          <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0" role="group" aria-label={t(lang, "tools.filterLabel")}>
            <button type="button" onClick={() => pick("all")} aria-pressed={category === "all"} className={`inline-flex h-9 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg px-3 text-sm outline-none transition-colors ${category === "all" ? "border border-transparent bg-secondary font-medium text-foreground" : "border border-border-strong bg-surface text-foreground hover:bg-button-hover"}`}>{t(lang, "tools.all")}</button>
            {pills.map((key) => (
              <button key={key} type="button" onClick={() => pick(key)} aria-pressed={category === key} className={`inline-flex h-9 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-lg px-3 text-sm outline-none transition-colors ${category === key ? "border border-transparent bg-secondary font-medium text-foreground" : "border border-border-strong bg-surface text-foreground hover:bg-button-hover"}`}>{catLabel(lang, key === "other" ? null : key)}</button>
            ))}
          </div>
        </div>

        {tools.length === 0 ? (
          <EmptyState icon={Library} title={t(lang, "tools.emptyTitle")} subtitle={t(lang, "tools.emptySub")} />
        ) : pageItems.length === 0 ? (
          <EmptyState icon={CircleAlert} title={t(lang, "tools.noResultsTitle")} subtitle={t(lang, "tools.noResultsSub")} />
        ) : (
          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {pageItems.map((t: ChocodeTool) => (
                <article key={t.id} className={`${CARD_HOVERABLE} flex min-w-0 flex-col p-4 sm:p-5`}>
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-background text-muted"><ToolIcon name={t.icon} /></span>
                    <span className={`${BADGE} ${safetyBadgeClass(toolSafetyLabel(t))}`}>{safetyLabelText(lang, t)}</span>
                  </div>
                  <Link href={`/tools/${t.id}`} className="mt-4 block min-w-0 outline-none hover:underline">
                    {/* truncate cần white-space:nowrap inline: globals.css có
                        h1,h2,h3 { text-wrap:balance } (không layer) nên thắng
                        utility truncate (nằm trong @layer) và tiêu đề wrap 2 dòng. */}
                    <h3 className="truncate text-base font-semibold text-foreground" style={{ whiteSpace: "nowrap" }}>{t.name}</h3>
                  </Link>
                  <p className="mt-1 line-clamp-2 min-h-10 break-words text-sm text-muted">{stripMarkdown(t.excerpt)}</p>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <p className="min-w-0 truncate text-xs text-muted">{catLabel(lang, t.category)} · {tf(lang, "tools.updated", { date: formatDate(t.createdAt) })}</p>
                    <Link href={`/tools/${t.id}`} className="inline-flex h-8 shrink-0 items-center gap-1 text-sm font-medium text-primary outline-none hover:underline">{tf(lang, "tools.viewDetail")} <ArrowRight size={16} aria-hidden="true" /></Link>
                  </div>
                </article>
              ))}
            </div>

            {pageCount > 1 && (
              <nav aria-label={t(lang, "tools.pagination")} className="flex flex-wrap items-center justify-center gap-2">
                <button type="button" disabled={safePage <= 1} onClick={() => setPage(safePage - 1)} className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-button-hover disabled:pointer-events-none disabled:opacity-50">{t(lang, "tools.prev")}</button>
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                  <button key={n} type="button" onClick={() => setPage(n)} aria-current={n === safePage ? "page" : undefined} className={`grid size-10 cursor-pointer place-items-center rounded-xl text-sm tabular-nums outline-none transition-colors ${n === safePage ? "bg-secondary font-medium text-foreground" : "text-muted hover:bg-item-hover hover:text-foreground"}`}>{n}</button>
                ))}
                <button type="button" disabled={safePage >= pageCount} onClick={() => setPage(safePage + 1)} className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-button-hover disabled:pointer-events-none disabled:opacity-50">{t(lang, "tools.next")}</button>
              </nav>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
