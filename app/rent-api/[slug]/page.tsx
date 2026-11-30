"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Check, ChevronRight, CircleCheck, Clock, KeyRound, ShoppingBag, Sparkles, Video, Zap } from "lucide-react";
import { API_PLATFORMS, formatVnd, type ApiPlatform } from "../../lib/catalog/apis";
import { fetchCmsSettings, type CmsApiPlatform } from "@/app/lib/cms";
import { PlatformLogo } from "../../components/PlatformLogo";
import { useSession } from "../../components/useSession";
import { t, tf, tOr, useLang } from "../../components/language";

type Endpoint = { id: string; title: string; method: string; url: string; platform: string; category: string; description: string; baseUrl: string };

// Thẻ gốc: rounded-2xl bg-surface shadow-card ring-1 ring-card.
// shadow-card / ring-card chưa có trong globals.css nên dùng token var tương đương.
const CARD = "rounded-2xl bg-surface p-5 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)] sm:p-6";
const CARD_PLAIN = "rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]";

const MONTHS = [1, 3, 6, 12] as const;

// Màu accent theo từng nền tảng — theo trang chi tiết gốc
// (muse = blue, shopee = amber, shopee-affiliate = rose, tiktok-app = rose).
const ACCENTS = {
  muse: { tile: "bg-primary-light text-primary", text: "text-primary", ring: "ring-primary", icon: Sparkles },
  shopee: { tile: "bg-warning-bg text-warning", text: "text-warning", ring: "ring-warning", icon: ShoppingBag },
  "shopee-affiliate": { tile: "bg-danger-bg text-danger", text: "text-danger", ring: "ring-danger", icon: ShoppingBag },
  "tiktok-app": { tile: "bg-danger-bg text-danger", text: "text-danger", ring: "ring-danger", icon: Video },
} as const;

function formatDateVi(d: Date): string {
  return d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function ApiDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const lang = useLang();
  const [slug, setSlug] = useState<string | null>(null);
  const [term, setTerm] = useState<number>(1);
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [endpointsLoaded, setEndpointsLoaded] = useState(false);
  const { loggedIn } = useSession();

  useEffect(() => {
    let alive = true;
    void params.then((p) => { if (alive) setSlug(p.slug); });
    return () => { alive = false; };
  }, [params]);

  const platform: ApiPlatform | undefined = API_PLATFORMS.find((p) => p.slug === slug);
  // Logo do admin tải lên trong CMS (cms_rent_apis); không có thì dùng icon mặc định.
  const [logoUrl, setLogoUrl] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (!slug) return;
    let alive = true;
    void fetchCmsSettings(["cms_rent_apis"])
      .then((settings) => {
        if (!alive) return;
        const raw = settings["cms_rent_apis"] as { platforms?: unknown } | undefined;
        const found = Array.isArray(raw?.platforms)
          ? (raw.platforms as CmsApiPlatform[]).find((p) => p.slug === slug)
          : undefined;
        if (found?.logoUrl) setLogoUrl(found.logoUrl);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [slug]);

  useEffect(() => {
    if (!platform) return;
    let alive = true;
    fetch("/data/rent-api-endpoints.json", { cache: "force-cache" })
      .then((r) => r.json())
      .then((all: Endpoint[]) => { if (alive) { setEndpoints(all.filter((e) => e.platform === platform.slug)); setEndpointsLoaded(true); } })
      .catch(() => { if (alive) setEndpointsLoaded(true); });
    return () => { alive = false; };
  }, [platform]);

  const groups = useMemo(() => {
    const out: { name: string; items: Endpoint[] }[] = [];
    for (const e of endpoints) {
      // Tên nhóm trong JSON có tiền tố số ("00. Ký & Bảo mật") — gốc strip tiền tố khi hiển thị.
      const name = e.category.replace(/^\d+\.\s*/, "");
      const g = out.find((x) => x.name === name);
      if (g) g.items.push(e);
      else out.push({ name, items: [e] });
    }
    return out;
  }, [endpoints]);

  if (slug === null) {
    return (
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6" role="status" aria-label="Loading">
        <div className="h-5 w-24 animate-pulse rounded-lg bg-skeleton" />
        <div className="h-40 animate-pulse rounded-2xl bg-skeleton" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-96 animate-pulse rounded-2xl bg-skeleton" />
          ))}
        </div>
      </main>
    );
  }
  if (!platform) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className={`flex flex-col items-center justify-center px-6 py-10 text-center ${CARD_PLAIN}`}>
          <div className="mb-4 grid size-12 place-items-center rounded-xl bg-background text-muted">
            <KeyRound className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mb-1 text-base font-semibold text-foreground">{t(lang, "rentapi.notFound")}</h3>
          <div className="mt-4 flex items-center justify-center">
            <Link href="/rent-api" className="hub-btn-secondary hub-btn text-sm">{t(lang, "rentapi.viewOtherApis")}</Link>
          </div>
        </div>
      </main>
    );
  }

  const accent = ACCENTS[platform.slug];
  const free = platform.plans[0];
  const termDiscount = term === 1 ? 0 : platform.cycleDiscounts[term as 3 | 6 | 12] ?? 0;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-5 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex min-w-0 items-center overflow-hidden">
        <ol className="flex min-w-0 items-center">
          <li className="hidden min-w-0 items-center sm:flex">
            <Link href="/" className="max-w-[100px] shrink-0 truncate text-sm font-medium text-muted transition-colors hover:text-foreground sm:max-w-[160px]">{t(lang, "nav.home")}</Link>
          </li>
          <li className="hidden min-w-0 items-center sm:flex">
            <ChevronRight size={14} className="mx-1 hidden h-3.5 w-3.5 shrink-0 text-muted sm:block" aria-hidden="true" />
            <Link href="/rent-api" className="max-w-[100px] shrink-0 truncate text-sm font-medium text-muted transition-colors hover:text-foreground sm:max-w-[160px]">{t(lang, "nav.rentApi")}</Link>
          </li>
          <li className="flex min-w-0 items-center">
            <ChevronRight size={14} className="mx-1 hidden h-3.5 w-3.5 shrink-0 text-muted sm:block" aria-hidden="true" />
            <span className="min-w-0 truncate text-sm font-medium text-foreground">{platform.name}</span>
          </li>
        </ol>
      </nav>
      <Link href="/rent-api" className="group inline-flex w-fit items-center gap-1.5 text-sm text-muted outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)]">
        <ArrowLeft size={16} className="transition-transform group-hover:-translate-x-0.5 motion-reduce:transition-none" aria-hidden="true" />
        {t(lang, "rentapi.allApis")}
      </Link>

      <section className={`${CARD_PLAIN} p-0`}>
        <div className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 gap-4">
            <PlatformLogo logoUrl={logoUrl} slug={platform.slug} size="size-14" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-foreground">{platform.name}</h1>
                <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium bg-success-bg text-success">{t(lang, "rentapi.onSale")}</span>
                <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium bg-neutral-bg text-neutral">{platform.group}</span>
              </div>
              <p className="mt-1 max-w-2xl text-sm text-muted [text-wrap:pretty]">{tOr(lang, `rentapi.${platform.slug}.desc`, platform.description)}</p>
              <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                {platform.highlights.map((h) => (
                  <li key={h} className="inline-flex items-center gap-1.5 text-sm text-foreground">
                    <CircleCheck size={16} strokeWidth={1.5} className={accent.text} aria-hidden="true" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link href="/docs" className="hub-btn-secondary hub-btn text-sm">
              <BookOpen size={16} aria-hidden="true" />
              {t(lang, "rentapi.docsTry")}
            </Link>
          </div>
        </div>
      </section>

      {/* Gốc chỉ hiện mục này khi đã đăng nhập (gói Free mặc định hoặc gói đang dùng).
          Chưa đăng nhập thì không có mục này. Số liệu thật theo gói vẫn cần API subscription — xem báo cáo. */}
      {loggedIn && (
        <section aria-label={t(lang, "rentapi.currentPlan")} className={`${CARD_PLAIN} flex flex-col gap-4 p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs text-muted">{t(lang, "rentapi.currentPlan")}</p>
              <p className="text-lg font-semibold text-foreground">Free</p>
            </div>
            <span className="inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium bg-primary-light text-primary">{t(lang, "rentapi.freeWord")}</span>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="text-muted">{t(lang, "rentapi.used")}</span>
              <span className="tabular-nums text-foreground">
                <span className="font-semibold">0</span>
                <span className="text-muted"> / {new Intl.NumberFormat("vi-VN").format(free.requestsPerMonth)}</span>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0}>
              <div className="h-full rounded-full bg-primary transition-[width] duration-500 motion-reduce:transition-none" style={{ width: "0%" }} />
            </div>
          </div>
          <div className="grid grid-cols-1 divide-y divide-border rounded-xl bg-background sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              { icon: Clock, label: t(lang, "rentapi.refreshAt"), value: formatDateVi(nextMonthStart) },
              { icon: KeyRound, label: t(lang, "rentapi.speed"), value: tf(lang, "rentapi.perMin", { n: free.rateLimitPerMin }) },
              { icon: CircleCheck, label: t(lang, "rentapi.thisMonthFrom"), value: formatDateVi(monthStart) },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-2.5 px-3 py-3">
                <Icon size={16} className="size-4 shrink-0 text-muted" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs text-muted">{label}</p>
                  <p className="truncate text-sm font-medium tabular-nums text-foreground">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-label={t(lang, "rentapi.choosePlan")} className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-foreground">{t(lang, "rentapi.choosePlan")}</h2>
            <p className="text-sm text-muted">{t(lang, "rentapi.choosePlanSub")}</p>
          </div>
          <div className="grid w-full grid-cols-4 gap-1 rounded-xl bg-surface p-1 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)] sm:inline-flex sm:w-auto" role="radiogroup" aria-label={t(lang, "rentapi.monthsLabel")}>
            {MONTHS.map((m) => {
              const discount = m === 1 ? 0 : platform.cycleDiscounts[m as 3 | 6 | 12] ?? 0;
              const active = term === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTerm(m)}
                  className={`inline-flex h-12 cursor-pointer flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-lg px-1 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--ring-focus)] sm:h-9 sm:flex-row sm:gap-1.5 sm:px-3 ${active ? "bg-primary text-primary-foreground" : "text-muted hover:bg-item-hover hover:text-foreground"}`}
                >
                  {tf(lang, "rentapi.months", { m })}
                  {discount > 0 && (
                    <span className={`rounded-md px-1.5 py-0.5 text-xs tabular-nums ${active ? "bg-primary-hover text-primary-foreground" : "bg-success-bg text-success"}`}>-{discount}%</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
        <div className="stagger grid grid-cols-1 gap-4 pt-3 sm:grid-cols-2 xl:grid-cols-4">
          {platform.plans.map((plan) => {
            const monthly = plan.priceMonthly <= 0 ? plan.priceMonthly : Math.round(plan.priceMonthly * (1 - termDiscount / 100));
            const total = monthly > 0 ? monthly * term : 0;
            // Gốc: plan.highlight → viền + tia sét accent; plan.badge → pill "Phổ biến nhất".
            // Dữ liệu mình chưa có cờ highlight nên suy ra: Basic (gói trả phí rẻ nhất) và gói có badge đều highlight.
            const highlighted = plan.id === "basic" || Boolean(plan.badge);
            return (
              <article
                key={plan.id}
                className={`relative flex h-full flex-col rounded-2xl bg-surface p-5 shadow-[var(--elevation-card)] ring-1 transition-shadow duration-200 hover:shadow-[var(--elevation-card-hover)] ${highlighted ? `ring-2 ${accent.ring}` : "ring-[var(--card-ring)]"}`}
              >
                {plan.badge && (
                  <span className="absolute -top-3 left-5 rounded-lg bg-surface">
                    <span className={`inline-flex h-6 items-center rounded-lg px-2.5 text-xs font-medium ring-1 ${accent.tile} ${accent.ring}`}>{plan.badge}</span>
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold text-foreground">{plan.name}</h3>
                  {highlighted && <Zap size={16} strokeWidth={1.5} className={accent.text} aria-hidden="true" />}
                </div>
                <p className="mt-1 text-sm text-muted [text-wrap:pretty]">{plan.description}</p>
                <div className="mt-4 flex items-baseline gap-1">
                  {plan.priceMonthly === 0 ? (
                    <span className="text-2xl font-semibold text-foreground">{t(lang, "rentapi.freeWord")}</span>
                  ) : plan.priceMonthly < 0 ? (
                    <span className="text-2xl font-semibold text-foreground">{t(lang, "rentapi.contactPrice")}</span>
                  ) : (
                    <>
                      <span className="text-2xl font-semibold tabular-nums text-foreground">{formatVnd(monthly)}</span>
                      <span className="text-sm text-muted">{t(lang, "rentapi.perMonth")}</span>
                    </>
                  )}
                </div>
                <p className="mt-0.5 min-h-5 text-xs text-muted tabular-nums">
                  {plan.priceMonthly > 0 && term > 1 ? (
                    <>
                      {termDiscount > 0 && <span className="mr-1 line-through">{formatVnd(plan.priceMonthly * term)}</span>}
                      {tf(lang, "rentapi.payFor", { total: formatVnd(total), term })}
                    </>
                  ) : plan.priceMonthly === 0 ? (
                    t(lang, "rentapi.freeNote")
                  ) : plan.priceMonthly < 0 ? (
                    t(lang, "rentapi.quoteNote")
                  ) : (
                    t(lang, "rentapi.payWallet")
                  )}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-background p-3 text-xs">
                  <div>
                    <p className="text-muted">{t(lang, "rentapi.limit")}</p>
                    <p className="mt-0.5 font-medium tabular-nums text-foreground">
                      {plan.requestsPerMonth === 0 ? t(lang, "rentapi.unlimited") : tf(lang, "rentapi.perMonthCount", { n: new Intl.NumberFormat("vi-VN").format(plan.requestsPerMonth) })}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted">{t(lang, "rentapi.speed")}</p>
                    <p className="mt-0.5 font-medium tabular-nums text-foreground">
                      {plan.rateLimitPerMin === 0 ? t(lang, "rentapi.unlimitedSpeed") : tf(lang, "rentapi.perMin", { n: plan.rateLimitPerMin })}
                    </p>
                  </div>
                </div>
                <ul className="mt-4 flex flex-1 flex-col gap-2 text-sm">
                  {plan.features.map((f) => (
                    <li key={f} className="flex gap-2 text-foreground">
                      <Check size={16} strokeWidth={1.5} className={`mt-0.5 size-4 shrink-0 ${accent.text}`} aria-hidden="true" />
                      <span className="[text-wrap:pretty]">{f}</span>
                    </li>
                  ))}
                </ul>
                {plan.id === "free" ? (
                  <Link href="/login" className="hub-btn-secondary hub-btn mt-5 w-full justify-center text-sm">{t(lang, "rentapi.loginToUse")}</Link>
                ) : plan.priceMonthly < 0 ? (
                  <Link href="/contact" className="hub-btn-secondary hub-btn mt-5 w-full justify-center text-sm">{t(lang, "rentapi.contactQuote")}</Link>
                ) : (
                  <Link href="/contact" className={`hub-btn mt-5 w-full justify-center text-sm ${highlighted ? "" : "hub-btn-secondary"}`}>{t(lang, "rentapi.buyPlan")}</Link>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <div lang={lang} className="flex flex-col gap-3">
        <section aria-label={tf(lang, "rentapi.aboutPlatform", { name: platform.name })} className={CARD}>
          <h2 className="text-lg font-semibold text-foreground">{tf(lang, "rentapi.rentOn", { name: platform.name })}</h2>
          <p className="mt-2 text-sm text-muted [text-wrap:pretty]">
            <b className="text-foreground">{platform.name}</b> {t(lang, "rentapi.introA")}{" "}
            <b className="text-foreground">{platform.introPlatformName}</b> {t(lang, "rentapi.introB")} {platform.introEndpointCount} {t(lang, "rentapi.introC")} {platform.introGroupCount} {t(lang, "rentapi.introD")} {formatVnd(platform.fromPrice)}{t(lang, "rentapi.introE")} {new Intl.NumberFormat("vi-VN").format(platform.freeQuota)} {t(lang, "rentapi.introF")} {platform.freeRate} {t(lang, "rentapi.introG")}
          </p>
          <p className="mt-2 text-sm text-muted [text-wrap:pretty]">
            {tf(lang, "rentapi.independent", { name: platform.introPlatformName })}
          </p>
        </section>

        <section aria-label={tf(lang, "rentapi.howToCall", { name: platform.name })} className={CARD}>
          <h2 className="text-lg font-semibold text-foreground">{tf(lang, "rentapi.howToCall", { name: platform.name })}</h2>
          <p className="mt-2 text-sm text-muted [text-wrap:pretty]">
            {t(lang, "rentapi.howA")} <code className="font-mono text-foreground">X-API-Key</code>
            {platform.baseUrl ? (
              <>
                {" "}
                {t(lang, "rentapi.howB")}{" "}
                <code className="break-all font-mono text-foreground">{platform.baseUrl}</code>
              </>
            ) : null}
            {t(lang, "rentapi.howC")}{" "}
            <Link href="/docs" className="font-medium text-primary underline">{t(lang, "rentapi.howDocsLink")}</Link>.
          </p>
        </section>

        {endpointsLoaded && groups.length > 0 && (
          <section aria-label={tf(lang, "rentapi.endpointList", { name: platform.name })} className={CARD}>
            <h2 className="text-lg font-semibold text-foreground">{tf(lang, "rentapi.endpointList", { name: platform.name })}</h2>
            <div className="mt-3 divide-y divide-border">
              {groups.map((g) => (
                <details key={g.name} className="py-3">
                  <summary className="cursor-pointer text-sm font-medium text-foreground">
                    <h3 className="inline">{g.name}</h3>
                    <span className="ml-1.5 tabular-nums text-muted">{g.items.length}</span>
                  </summary>
                  <ul className="mt-2 flex flex-col gap-2">
                    {g.items.map((e) => (
                      <li key={e.id} className="text-sm text-foreground">
                        {e.title}
                        <code className="block break-all font-mono text-xs text-muted">{e.method} {e.url}</code>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          </section>
        )}
        {!endpointsLoaded && (
          <section aria-label={tf(lang, "rentapi.endpointList", { name: platform.name })} className={CARD}>
            <h2 className="text-lg font-semibold text-foreground">{tf(lang, "rentapi.endpointList", { name: platform.name })}</h2>
            <div className="mt-3 h-24 animate-pulse rounded-xl bg-skeleton" />
          </section>
        )}
      </div>
    </main>
  );
}
