"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, Check, ChevronDown, KeyRound, Sparkles, Wallet } from "lucide-react";
import { API_PLATFORMS, formatVnd, type ApiPlatform } from "../../lib/chocode/apis";

type Endpoint = { id: string; title: string; method: string; url: string; platform: string; category: string; description: string; baseUrl: string };

const TERMS = [
  { months: 1, discount: 0 },
  { months: 3, discount: 5 },
  { months: 6, discount: 10 },
  { months: 12, discount: 20 },
] as const;

function methodClass(method: string) {
  return method === "POST" ? "bg-blue-500/10 text-blue-600" : "bg-emerald-500/10 text-emerald-600";
}

export default function ApiDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const [slug, setSlug] = useState<string | null>(null);
  const [term, setTerm] = useState<number>(1);
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let alive = true;
    void params.then((p) => { if (alive) setSlug(p.slug); });
    return () => { alive = false; };
  }, [params]);

  const platform: ApiPlatform | undefined = API_PLATFORMS.find((p) => p.slug === slug);

  useEffect(() => {
    if (!platform) return;
    let alive = true;
    fetch("/data/chocode-endpoints.json", { cache: "force-cache" })
      .then((r) => r.json())
      .then((all: Endpoint[]) => { if (alive) setEndpoints(all.filter((e) => e.platform === platform.slug)); })
      .catch(() => {});
    return () => { alive = false; };
  }, [platform]);

  const groups = useMemo(() => {
    const out: { name: string; items: Endpoint[] }[] = [];
    for (const e of endpoints) {
      const g = out.find((x) => x.name === e.category);
      if (g) g.items.push(e);
      else out.push({ name: e.category, items: [e] });
    }
    return out;
  }, [endpoints]);

  if (slug === null) return <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6"><div className="chocode-card animate-pulse p-10">Đang tải…</div></main>;
  if (!platform) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className="chocode-card p-10 text-center">
          <h1 className="text-2xl font-black text-[var(--foreground)]">Không tìm thấy API</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">API này không có trong danh sách thuê.</p>
          <Link href="/rent-api" className="chocode-btn mt-6">Xem tất cả API</Link>
        </div>
      </main>
    );
  }

  const free = platform.plans[0];
  const termDiscount = platform.cycleDiscounts[term as 3 | 6 | 12] ?? 0;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-[var(--muted)]">
        <Link href="/" className="hover:text-[var(--primary)]">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <Link href="/rent-api" className="hover:text-[var(--primary)]">Thuê API</Link>
        <span aria-hidden="true">/</span>
        <span className="text-[var(--foreground)]">{platform.name}</span>
      </nav>
      <Link href="/rent-api" className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--primary)] hover:underline"><ArrowLeft size={16} /> Tất cả API</Link>

      <header className="chocode-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]"><Sparkles size={28} /></span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black text-[var(--foreground)] sm:text-3xl">{platform.name}</h1>
              <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-black uppercase text-emerald-600">Đang bán</span>
              <span className="rounded-full bg-[var(--primary-light)] px-2.5 py-1 text-[11px] font-black uppercase text-[var(--primary)]">{platform.group}</span>
            </div>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[var(--muted)]">{platform.description}</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {platform.highlights.map((h) => (
                <li key={h} className="flex items-start gap-2 text-sm font-semibold text-[var(--foreground)]"><Check size={16} className="mt-0.5 shrink-0 text-emerald-500" strokeWidth={3} />{h}</li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link href="/docs" className="chocode-btn text-sm"><BookOpen size={16} /> Tài liệu &amp; chạy thử</Link>
              <a href="#chon-goi" className="chocode-btn-secondary chocode-btn text-sm">Chọn gói</a>
            </div>
          </div>
        </div>
      </header>

      <section aria-label="Gói hiện tại" className="chocode-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-black text-[var(--foreground)]">Gói hiện tại: Free</h2>
          <Link href="/login" className="chocode-btn-secondary chocode-btn !py-2 text-sm"><KeyRound size={15} /> Đăng nhập để dùng</Link>
        </div>
        <div className="mt-4">
          <div className="flex items-center justify-between text-sm font-bold"><span>Đã dùng 0/{new Intl.NumberFormat("vi-VN").format(free.requestsPerMonth)} lượt</span><span>0%</span></div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--secondary)]"><div className="h-full w-0 rounded-full bg-[var(--primary)]" /></div>
        </div>
        <div className="mt-4 grid gap-3 text-center sm:grid-cols-3">
          <div className="rounded-xl bg-[var(--background)] p-3"><p className="text-[10px] font-black uppercase tracking-[.14em] text-[var(--muted)]">Làm mới</p><p className="mt-1 text-sm font-black">Đầu mỗi tháng</p></div>
          <div className="rounded-xl bg-[var(--background)] p-3"><p className="text-[10px] font-black uppercase tracking-[.14em] text-[var(--muted)]">Tốc độ</p><p className="mt-1 text-sm font-black">{free.rateLimitPerMin} lượt/phút</p></div>
          <div className="rounded-xl bg-[var(--background)] p-3"><p className="text-[10px] font-black uppercase tracking-[.14em] text-[var(--muted)]">Kỳ hiện tại</p><p className="mt-1 text-sm font-black">Tháng này</p></div>
        </div>
      </section>

      <section id="chon-goi" aria-label="Chọn gói" className="space-y-4">
        <div>
          <h2 className="text-xl font-black text-[var(--foreground)]">Chọn gói</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Mua là kích hoạt ngay trên API key của bạn. Mua nhiều tháng được giảm giá.</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn kỳ hạn">
          {TERMS.map((t) => (
            <button key={t.months} type="button" onClick={() => setTerm(t.months)} aria-pressed={term === t.months} className={`rounded-full px-4 py-2 text-sm font-bold transition ${term === t.months ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--background)]"}`}>
              {t.months} tháng{t.discount > 0 ? ` -${t.discount}%` : ""}
            </button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {platform.plans.map((plan) => {
            const monthly = plan.priceMonthly <= 0 ? plan.priceMonthly : Math.round(plan.priceMonthly * (1 - termDiscount / 100));
            const total = monthly > 0 ? monthly * term : 0;
            return (
              <article key={plan.id} className={`chocode-card relative flex flex-col p-5 ${plan.badge ? "ring-2 ring-[var(--primary)]" : ""}`}>
                {plan.badge && <span className="absolute -top-3 left-4 rounded-full bg-[var(--primary)] px-2.5 py-1 text-[11px] font-black text-white">{plan.badge}</span>}
                <h3 className="text-lg font-black text-[var(--foreground)]">{plan.name}</h3>
                <p className="mt-1 min-h-10 text-xs leading-5 text-[var(--muted)]">{plan.description}</p>
                <p className="mt-3">
                  {plan.priceMonthly === 0 ? (
                    <span className="text-2xl font-black text-[var(--foreground)]">Miễn phí</span>
                  ) : plan.priceMonthly < 0 ? (
                    <span className="text-2xl font-black text-[var(--foreground)]">Liên hệ</span>
                  ) : (
                    <><span className="text-2xl font-black text-[var(--foreground)]">{formatVnd(monthly)}</span><span className="text-sm font-bold text-[var(--muted)]">/tháng</span></>
                  )}
                </p>
                {plan.priceMonthly > 0 && term > 1 && <p className="text-xs font-semibold text-[var(--muted)]">Tổng {formatVnd(total)} / {term} tháng</p>}
                {plan.priceMonthly === 0 && <p className="text-xs font-semibold text-[var(--muted)]">Mặc định cho mọi API key, làm mới mỗi tháng</p>}
                {plan.priceMonthly < 0 && <p className="text-xs font-semibold text-[var(--muted)]">Báo giá theo nhu cầu</p>}
                {plan.priceMonthly > 0 && <p className="text-xs font-semibold text-[var(--muted)]">Thanh toán bằng số dư ví</p>}
                <div className="mt-3 space-y-2 border-t border-[var(--border-strong)] pt-3 text-sm">
                  <p className="flex justify-between font-bold"><span className="text-[var(--muted)]">Hạn mức</span><span>{plan.requestsPerMonth === 0 ? "Không giới hạn" : `${new Intl.NumberFormat("vi-VN").format(plan.requestsPerMonth)} lượt/tháng`}</span></p>
                  <p className="flex justify-between font-bold"><span className="text-[var(--muted)]">Tốc độ</span><span>{plan.rateLimitPerMin === 0 ? "Không giới hạn tốc độ" : `${plan.rateLimitPerMin} lượt/phút`}</span></p>
                </div>
                <ul className="mt-3 flex-1 space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm font-semibold"><Check size={15} className="mt-0.5 shrink-0 text-emerald-500" strokeWidth={3} />{f}</li>
                  ))}
                </ul>
                {plan.id === "free" ? (
                  <Link href="/login" className="chocode-btn-secondary chocode-btn mt-4 w-full justify-center text-sm">Đăng nhập để dùng</Link>
                ) : plan.priceMonthly < 0 ? (
                  <Link href="/contact" className="chocode-btn mt-4 w-full justify-center text-sm">Liên hệ báo giá</Link>
                ) : (
                  <Link href="/contact" className="chocode-btn mt-4 w-full justify-center text-sm"><Wallet size={16} /> Mua gói</Link>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section aria-label={`Giới thiệu ${platform.name}`} className="chocode-card p-5 sm:p-6">
        <h2 className="text-xl font-black text-[var(--foreground)]">Thuê {platform.name} trên GumballZ</h2>
        <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
          <b className="text-[var(--foreground)]">{platform.name}</b> của GumballZ là cổng RESTful JSON để lập trình viên và người bán kết nối với{" "}
          <b className="text-[var(--foreground)]">{platform.introPlatformName}</b> từ hệ thống của mình, gồm {platform.introEndpointCount} endpoint chia thành {platform.introGroupCount} nhóm. Giá thuê từ {formatVnd(platform.fromPrice)}/tháng. Gói Free có {new Intl.NumberFormat("vi-VN").format(platform.freeQuota)} lượt/tháng, {platform.freeRate} lượt/phút. GumballZ là dịch vụ độc lập, không phải đại diện chính thức của {platform.introPlatformName}.
        </p>
        <h3 className="mt-5 text-lg font-black text-[var(--foreground)]">Cách gọi {platform.name}</h3>
        <p className="mt-2 text-sm leading-7 text-[var(--muted)]">
          Tạo API key, gửi key trong header <code className="rounded bg-[var(--secondary)] px-1.5 py-0.5 font-mono text-[13px] font-bold">X-API-Key</code> và gọi tới{" "}
          <code className="rounded bg-[var(--secondary)] px-1.5 py-0.5 font-mono text-[13px] font-bold">{platform.baseUrl}</code>. Tham số và dữ liệu mẫu của từng endpoint nằm trong{" "}
          <Link href="/docs" className="font-bold text-[var(--primary)] underline">tài liệu API</Link>.
        </p>
      </section>

      <section aria-label={`Danh sách endpoint ${platform.name}`} className="space-y-3">
        <h2 className="text-xl font-black text-[var(--foreground)]">Danh sách endpoint {platform.name}</h2>
        {endpoints.length === 0 ? (
          <div className="chocode-card animate-pulse p-8 text-sm font-semibold text-[var(--muted)]">Đang tải danh sách endpoint…</div>
        ) : (
          groups.map((g) => {
            const open = openGroups[g.name] !== false;
            return (
              <div key={g.name} className="chocode-card overflow-hidden">
                <button type="button" onClick={() => setOpenGroups((s) => ({ ...s, [g.name]: !open }))} aria-expanded={open} className="flex w-full items-center justify-between gap-3 p-4 text-left">
                  <span className="text-sm font-black text-[var(--foreground)]">{g.name}</span>
                  <span className="flex items-center gap-2"><span className="rounded-full bg-[var(--primary-light)] px-2 py-0.5 text-xs font-black text-[var(--primary)]">{g.items.length}</span><ChevronDown size={17} className={`shrink-0 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`} /></span>
                </button>
                {open && (
                  <ol className="divide-y divide-[var(--border-strong)] border-t border-[var(--border-strong)]">
                    {g.items.map((e, i) => (
                      <li key={e.id}>
                        <Link href={`/docs?endpoint=${encodeURIComponent(e.id)}`} className="flex items-start gap-3 px-4 py-3 hover:bg-[var(--background)]">
                          <span className="w-8 shrink-0 pt-0.5 text-right text-xs font-black tabular-nums text-[var(--muted)]">{endpoints.indexOf(e) + 1}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-[var(--foreground)]">{e.title}</span>
                            <span className="mt-0.5 flex flex-wrap items-center gap-2">
                              <span className={`rounded px-1.5 py-0.5 text-[11px] font-black ${methodClass(e.method)}`}>{e.method}</span>
                              <code className="font-mono text-xs text-[var(--muted)]">{e.url}</code>
                            </span>
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            );
          })
        )}
      </section>
    </main>
  );
}
