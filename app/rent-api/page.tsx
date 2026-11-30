"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, KeyRound, Mail, MessageCircle, Search, ShoppingBag, Sparkles, UserRound, Video } from "lucide-react";
import HeroCarousel, { API_SLIDES } from "../components/HeroCarousel";
import { API_FAQ, API_PLATFORMS, formatVnd } from "../lib/chocode/apis";
import { fetchCmsSettings, type CmsApiPlatform } from "@/app/lib/cms";
import { t, tf, tOr, useLang } from "../components/language";

const GROUPS = ["Tất cả", "AI Suite", "E-commerce API", "Social API"] as const;

// Thẻ kiểu Chocode gốc: rounded-2xl bg-surface shadow-card ring-1 ring-card.
// shadow-card / ring-card chưa có trong globals.css nên dùng token var tương đương.
const CARD = "rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]";
const CARD_HOVER = "transition-shadow duration-200 hover:shadow-[var(--elevation-card-hover)]";

// Màu accent theo từng nền tảng — theo trang chi tiết gốc của Chocode
// (muse = blue, shopee = amber, shopee-affiliate = rose, tiktok-app = rose).
// Logo thật của Chocode là ảnh /platforms/*.webp|svg, repo mình chưa có file đó
// nên tạm dùng tile màu + icon (xem báo cáo cuối).
const ACCENTS = {
  muse: { tile: "bg-primary-light text-primary", icon: Sparkles },
  shopee: { tile: "bg-warning-bg text-warning", icon: ShoppingBag },
  "shopee-affiliate": { tile: "bg-danger-bg text-danger", icon: ShoppingBag },
  "tiktok-app": { tile: "bg-danger-bg text-danger", icon: Video },
} as const;

function PlatformTile({ slug, size = "size-11" }: { slug: string; size?: string }) {
  // Slug mới do admin thêm (không nằm trong 4 slug gốc) dùng tile mặc định.
  const { tile, icon: Icon } = (ACCENTS as Record<string, (typeof ACCENTS)[keyof typeof ACCENTS]>)[slug] ?? ACCENTS.muse;
  return (
    <span className={`grid ${size} shrink-0 place-items-center rounded-xl ${tile}`}>
      <Icon size={20} aria-hidden="true" />
    </span>
  );
}

export default function RentApiPage() {
  const lang = useLang();
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("Tất cả");
  const [q, setQ] = useState("");
  // Nguồn dữ liệu: CMS (cms_rent_apis), lỗi/trống → fallback dữ liệu cứng API_PLATFORMS.
  const [platforms, setPlatforms] = useState<CmsApiPlatform[]>(API_PLATFORMS);

  useEffect(() => {
    let active = true;
    void fetchCmsSettings(["cms_rent_apis"])
      .then((settings) => {
        if (!active) return;
        const raw = settings["cms_rent_apis"] as { platforms?: unknown } | undefined;
        if (raw && Array.isArray(raw.platforms)) {
          setPlatforms((raw.platforms as CmsApiPlatform[]).filter((p) => !p.hidden));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return platforms.filter((p) => {
      if (group !== "Tất cả" && p.group !== group) return false;
      if (!query) return true;
      return `${p.name} ${p.description}`.toLowerCase().includes(query);
    });
  }, [group, q, platforms]);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6">
      <HeroCarousel slides={API_SLIDES} label={t(lang, "nav.rentApi")} />

      <section aria-label={t(lang, "rentapi.listLabel")} className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label={t(lang, "rentapi.filterGroupLabel")}>
            {GROUPS.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGroup(g)}
                aria-pressed={group === g}
                className={`inline-flex h-8 cursor-pointer items-center rounded-lg px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] ${group === g ? "bg-secondary text-foreground" : "text-muted hover:bg-item-hover hover:text-foreground"}`}
              >
                {g === "Tất cả" ? t(lang, "rentapi.groupAll") : g}
                {g === "Tất cả" && <span className="ml-1.5 tabular-nums text-muted">{platforms.length}</span>}
              </button>
            ))}
          </div>
          <label className="relative w-full sm:max-w-xs">
            <span className="sr-only">{t(lang, "rentapi.searchLabel")}</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              type="search"
              placeholder={t(lang, "rentapi.searchPlaceholder")}
              className="h-11 w-full rounded-xl border border-border-strong bg-surface pl-9 pr-3 text-base text-foreground outline-none placeholder:text-muted focus:border-[var(--border-focus)] focus:ring-2 focus:ring-[var(--ring-focus)] md:h-10 md:text-sm"
            />
          </label>
        </div>

        {list.length === 0 ? (
          <div className={`flex flex-col items-center justify-center px-6 py-10 text-center ${CARD}`}>
            <div className="mb-4 grid size-12 place-items-center rounded-xl bg-background text-muted">
              <KeyRound className="h-6 w-6" aria-hidden="true" />
            </div>
            <h3 className="mb-1 text-base font-semibold text-foreground">
              {platforms.length === 0 ? t(lang, "rentapi.noApis") : t(lang, "rentapi.noMatch")}
            </h3>
            {platforms.length === 0 && <p className="mb-4 max-w-[45ch] text-sm text-muted">{t(lang, "rentapi.comeBackLater")}</p>}
          </div>
        ) : (
          <div className="stagger grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((p) => {
              const hasFree = p.plans.some((plan) => plan.priceMonthly === 0);
              return (
                <Link key={p.slug} href={`/rent-api/${p.slug}`} className="group rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)]">
                  <div className={`flex h-full flex-col rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)] ${CARD_HOVER}`}>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-start gap-3">
                        <PlatformTile slug={p.slug} />
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate text-base font-semibold text-foreground">{p.name}</h2>
                          <p className="text-xs text-muted">{p.group}</p>
                        </div>
                        <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium bg-success-bg text-success">{t(lang, "rentapi.onSale")}</span>
                      </div>
                      <p className="mt-3 line-clamp-2 text-sm text-muted [text-wrap:pretty]">{tOr(lang, `rentapi.${p.slug}.desc`, p.description)}</p>
                      {p.highlights.length > 0 && (
                        <ul className="mt-3 flex flex-wrap gap-1.5">
                          {p.highlights.slice(0, 3).map((f) => (
                            <li key={f} className="inline-flex h-6 items-center rounded-lg bg-background px-2 text-xs text-foreground">{f}</li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                        <div className="min-w-0 text-sm">
                          <p>
                            <span className="text-muted">{t(lang, "rentapi.from")} </span>
                            <span className="text-base font-semibold tabular-nums text-foreground">{formatVnd(p.fromPrice)}</span>
                            <span className="text-muted">{t(lang, "rentapi.perMonth")}</span>
                          </p>
                          <p className="mt-0.5 flex items-center gap-1 text-xs">
                            {hasFree ? (
                              <span className="text-success">{t(lang, "rentapi.hasFree")}</span>
                            ) : (
                              <span className="text-muted">{tf(lang, "rentapi.planCount", { n: p.plans.length })}</span>
                            )}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary">
                          <span className="link-grow">{t(lang, "rentapi.viewPlans")}</span>
                          <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section aria-label={t(lang, "rentapi.faqLabel")} className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {API_FAQ.map((item, i) => (
          <details key={item.q} className={`group p-5 ${CARD}`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-medium text-foreground">
              {tOr(lang, `rentapi.faq${i + 1}q`, item.q)}
              <ArrowRight size={16} className="size-4 shrink-0 text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden="true" />
            </summary>
            <p className="mt-2 text-sm text-muted [text-wrap:pretty]">{tOr(lang, `rentapi.faq${i + 1}a`, item.a)}</p>
          </details>
        ))}
      </section>

      <section aria-label={t(lang, "rentapi.contactLabel")} className={`overflow-hidden ${CARD}`}>
        {/* Gốc Chocode: khối này nằm trong footer chung, div trong có border-b
            ngăn với lưới link footer bên dưới. Trang mình chỉ có khối liên hệ
            nên bỏ border-b để khỏi double-border ở đáy thẻ. */}
        <div className="bg-background/50 p-3.5 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground">{t(lang, "rentapi.contactTitle")}</span>
            </div>
            <span className="text-xs text-muted">{t(lang, "rentapi.contactHours")}</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: t(lang, "rentapi.contactEmail"), value: "contact.gumballz@gmail.com", href: "mailto:contact.gumballz@gmail.com", icon: Mail, tone: "bg-sky-500/10 text-sky-500" },
              { label: t(lang, "rentapi.contactSupportLabel"), value: t(lang, "rentapi.contactOpenPage"), href: "/contact", icon: MessageCircle, tone: "bg-emerald-500/10 text-emerald-500" },
              { label: t(lang, "rentapi.contactDocs"), value: t(lang, "rentapi.contactDocsValue"), href: "/docs", icon: BookOpen, tone: "bg-amber-500/10 text-amber-500" },
              { label: t(lang, "rentapi.contactAccount"), value: t(lang, "rentapi.contactAccountValue"), href: "/account", icon: UserRound, tone: "bg-violet-500/10 text-violet-500" },
            ].map(({ label, value, href, icon: Icon, tone }) => (
              <a
                key={label}
                href={href}
                className="group flex items-center justify-between gap-3 rounded-xl border border-border-strong bg-surface p-3 outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-focus)] hover:bg-button-hover focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}>
                    <Icon size={20} className="object-contain transition-transform duration-200 group-hover:scale-105" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs text-muted">{label}</p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-foreground group-hover:text-primary">{value}</p>
                  </div>
                </div>
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-background text-muted transition-all duration-200 group-hover:bg-primary group-hover:text-primary-foreground">
                  <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
