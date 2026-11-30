"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Package, RefreshCw, Search, XCircle } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { fetchCmsSettings } from "@/app/lib/cms";
import LoginGate from "@/app/components/LoginGate";
import { useLang, t, tf, type Lang } from "@/app/components/language";

// Trang "Đã mua" kiểu Chocode (/purchases): danh sách sản phẩm đã mua + tab
// "Tra cứu giao dịch" giữ lại form tra cứu cũ (public, không cần đăng nhập).
// Dữ liệu đã mua lấy thật từ /api/account/purchases — cùng API và cùng shape
// Purchase như /account. Không bịa sản phẩm, không đổi API.

type Purchase = {
  id: string;
  amount: number;
  status: string;
  metadata: {
    type?: string;
    category?: string;
    duration_days?: number;
    product_title?: string;
    offer_title?: string;
    prize_type?: string;
    prize_amount?: number;
    prize_label?: string;
    quantity?: number;
    offer_type?: string;
    manual_review_requested?: boolean;
    manual_review_status?: string;
  };
  created_at: string;
};

const money = (amount: number) => `${new Intl.NumberFormat("vi-VN").format(amount)}₫`;

function typeLabel(lang: Lang, type?: string): string {
  const map: Record<string, string> = {
    product: t(lang, "history.typeProduct"),
    key: t(lang, "history.typeKey"),
    game_account: t(lang, "history.typeGameAccount"),
    game_account_offer_purchase: t(lang, "history.typeGameAccount"),
    external_game_account: t(lang, "history.typeGameAccount"),
    wallet_topup: t(lang, "history.typeWalletTopup"),
    lucky_wheel_spin_fee: t(lang, "history.typeWheel"),
    lucky_wheel_prize: t(lang, "history.typeWheel"),
  };
  return map[type || ""] || t(lang, "history.typeProduct");
}

// Viên trạng thái kiểu Chocode (StatusBadge gốc): h-6, rounded-lg, px-2,
// text-xs font-medium; màu theo map RS của gốc (pending = neutral,
// success/completed = success, failed = neutral vì gốc không có trạng thái failed).
function statusPill(lang: Lang, status: string): { label: string; pill: string } {
  const map: Record<string, { label: string; pill: string }> = {
    success: { label: t(lang, "history.statusDone"), pill: "bg-success-bg text-success" },
    pending: { label: t(lang, "history.statusPending"), pill: "bg-neutral-bg text-neutral" },
    failed: { label: t(lang, "history.statusFailed"), pill: "bg-neutral-bg text-neutral" },
  };
  return map[status] ?? map.pending;
}

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function purchaseTitle(purchase: Purchase, lang: Lang) {
  return (
    purchase.metadata?.offer_title ||
    purchase.metadata?.product_title ||
    purchase.metadata?.prize_label ||
    t(lang, "history.txFallback")
  );
}

// Nút phụ kiểu Chocode (trang gốc): h-10, rounded-xl, border, nền surface.
const CHOCODE_BUTTON =
  "inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-button-hover";

// Ô tìm kiếm kiểu Chocode (trang gốc): h-11 (md:h-10), rounded-xl, icon trái.
const CHOCODE_INPUT =
  "h-11 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-3 text-base text-foreground outline-none transition-shadow placeholder:text-muted focus:border-[var(--border-focus)] focus:ring-2 focus:ring-[var(--ring-focus)] md:h-10 md:text-sm";

export default function HistoryPage() {
  const lang = useLang();
  const [tab, setTab] = useState<"purchases" | "lookup">("purchases");

  // Tab khởi đầu theo CMS cms_purchases_mode ({mode: "list"|"lookup"|"transaction"}).
  // "transaction" → tab tra cứu (tab này chính là tra cứu theo mã giao dịch:
  // 1 form duy nhất, nhập mã đơn GUMZ... hoặc ID giao dịch — không có chế độ con).
  // CMS trống/lỗi → giữ mặc định "list" (tab Đã mua).
  useEffect(() => {
    let active = true;
    void fetchCmsSettings(["cms_purchases_mode"]).then((settings) => {
      if (!active) return;
      const raw = settings["cms_purchases_mode"];
      let mode: unknown;
      if (typeof raw === "string") {
        try {
          mode = (JSON.parse(raw) as { mode?: unknown }).mode;
        } catch {
          mode = raw;
        }
      } else if (raw && typeof raw === "object") {
        mode = (raw as { mode?: unknown }).mode;
      }
      if (mode === "lookup" || mode === "transaction") setTab("lookup");
      else if (mode === "list") setTab("purchases");
    });
    return () => {
      active = false;
    };
  }, []);

  // --- Tab "Đã mua" (danh sách thật từ /api/account/purchases) ---
  const [loggedIn, setLoggedIn] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data } = await supabase.auth.getUser();
        if (!data.user) {
          if (active) {
            setLoggedIn(false);
            setPurchases([]);
          }
          return;
        }
        if (active) setLoggedIn(true);
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) return;
        const res = await fetch("/api/account/purchases", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || t(lang, "history.errLoad"));
        if (active) setPurchases(json.data || []);
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) {
          setLoading(false);
          setAuthChecked(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return purchases;
    return purchases.filter((p) => purchaseTitle(p, lang).toLowerCase().includes(q));
  }, [purchases, query]);

  // --- Tab "Tra cứu giao dịch" (logic cũ giữ nguyên 100%) ---
  const [searchTerm, setSearchTerm] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [result, setResult] = useState<{ status: string; message: string; code: string } | null>(null);
  const [error, setError] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    setLookupLoading(true);
    setResult(null);
    setError("");

    try {
      const queryParam = searchTerm.trim().includes("GUMZ")
        ? `content=${searchTerm.trim()}`
        : `id=${searchTerm.trim()}`;
      const res = await fetch(`/api/check-transaction?${queryParam}`);
      const data = await res.json();

      if (data.success) {
        setResult({
          status: "success",
          message: t(lang, "history.txRecorded"),
          code: searchTerm,
        });
      } else {
        setError(t(lang, "history.notFound"));
      }
    } catch {
      setError(t(lang, "history.lookupErr"));
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
      <div className="page-in flex flex-col gap-6">
        <h1 className="sr-only">{t(lang, "history.gateTitle")}</h1>

        {/* Tab chuyển giữa danh sách đã mua (kiểu Chocode) và tra cứu giao dịch (cũ). */}
        <div role="tablist" aria-label={t(lang, "history.tabsAria")} className="flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "purchases"}
            onClick={() => setTab("purchases")}
            className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-xs font-bold transition ${
              tab === "purchases"
                ? "bg-[var(--primary)] text-white"
                : "border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--button-hover)]"
            }`}
          >
            <Package size={14} /> {t(lang, "history.purchased")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "lookup"}
            onClick={() => setTab("lookup")}
            className={`inline-flex h-9 items-center gap-2 rounded-full px-3.5 text-xs font-bold transition ${
              tab === "lookup"
                ? "bg-[var(--primary)] text-white"
                : "border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--button-hover)]"
            }`}
          >
            <Search size={14} /> {t(lang, "history.lookupTab")}
          </button>
        </div>

        {tab === "purchases" ? (
          <>
            {!authChecked || loading ? (
              <>
                <label className="relative block min-w-0 sm:max-w-md">
                  <span className="sr-only">{t(lang, "history.searchPurchased")}</span>
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t(lang, "history.searchPurchased")}
                    className={CHOCODE_INPUT}
                  />
                </label>
                {/* Skeleton kiểu gốc: 4 dòng, mỗi dòng 2 thanh pulse. */}
                <section className="overflow-hidden rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]">
                  <ul className="divide-y divide-border" role="status" aria-label={t(lang, "history.loading")}>
                    {[0, 1, 2, 3].map((i) => (
                      <li key={i} className="p-4 sm:px-5">
                        <div className="h-4 w-2/3 max-w-72 animate-pulse rounded-lg bg-skeleton" />
                        <div className="mt-2 h-3 w-1/3 max-w-40 animate-pulse rounded-lg bg-skeleton" />
                      </li>
                    ))}
                  </ul>
                </section>
              </>
            ) : !loggedIn ? (
              <LoginGate
                icon={Package}
                title={t(lang, "history.gateTitle")}
                description={t(lang, "history.gateDesc")}
                next="/history"
                benefits={[t(lang, "history.gateB1"), t(lang, "history.gateB2"), t(lang, "history.gateB3")]}
              />
            ) : (
              <>
                <label className="relative block min-w-0 sm:max-w-md">
                  <span className="sr-only">{t(lang, "history.searchPurchased")}</span>
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t(lang, "history.searchPurchased")}
                    className={CHOCODE_INPUT}
                  />
                </label>
                <section className="overflow-hidden rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]">
                  {loadError ? (
                    <div className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
                      <p className="min-w-0 flex-1 text-sm text-muted">{t(lang, "history.errLoad")}</p>
                      <button type="button" onClick={() => window.location.reload()} className={CHOCODE_BUTTON}>
                        <RefreshCw aria-hidden="true" className="size-4" />
                        {t(lang, "history.retry")}
                      </button>
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
                      <p className="min-w-0 flex-1 text-sm text-muted">
                        {purchases.length > 0
                          ? t(lang, "history.noMatch")
                          : t(lang, "history.noPurchases")}
                      </p>
                      {purchases.length === 0 && (
                        <Link href="/store" className={CHOCODE_BUTTON}>
                          {t(lang, "history.viewProducts")}
                        </Link>
                      )}
                    </div>
                  ) : (
                    <ul className="divide-y divide-border">
                      {filtered.map((p) => {
                        const pill = statusPill(lang, p.status);
                        const subtitle = [
                          typeLabel(lang, p.metadata?.type),
                          tf(lang, "history.quantity", { n: p.metadata?.quantity || 1 }),
                          formatDate(p.created_at),
                        ]
                          .filter(Boolean)
                          .join("  ");
                        return (
                          <li key={p.id}>
                            <Link
                              href="/account"
                              aria-label={tf(lang, "history.viewDetailAria", { title: purchaseTitle(p, lang) })}
                              className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 outline-none transition-colors hover:bg-surface-hover sm:px-5"
                            >
                              <span className="min-w-0 flex-1 basis-56">
                                <span className="block truncate text-sm font-medium text-foreground">
                                  {purchaseTitle(p, lang)}
                                </span>
                                <span className="mt-0.5 block truncate text-xs text-muted">{subtitle}</span>
                              </span>
                              <span className="text-sm font-medium tabular-nums text-foreground">
                                {money(p.amount)}
                              </span>
                              <span
                                className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-medium ${pill.pill}`}
                              >
                                {pill.label}
                              </span>
                              <span className="text-sm font-medium text-primary">{t(lang, "history.viewItem")}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              </>
            )}
          </>
        ) : (
          <>
            {/* Tra cứu giao dịch: logic cũ, chỉ đổi giao diện sang ngôn ngữ thẻ Chocode. */}
            <section className="overflow-hidden rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]">
              <div className="p-4 sm:p-5">
                <h2 className="text-base font-bold text-foreground">{t(lang, "history.lookupTitle")}</h2>
                <p className="mt-1 text-sm text-muted">
                  {t(lang, "history.lookupDesc")}
                </p>
                <form onSubmit={handleSearch} className="mt-4">
                  <label className="relative block min-w-0 sm:max-w-md">
                    <span className="sr-only">{t(lang, "history.lookupLabel")}</span>
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                    />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={t(lang, "history.lookupPh")}
                      className={`${CHOCODE_INPUT} font-mono`}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={lookupLoading || !searchTerm}
                    className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-medium text-white outline-none transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-50"
                  >
                    {lookupLoading ? t(lang, "history.searching") : t(lang, "history.check")}
                  </button>
                </form>

                {result && (
                  <div className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--success-bg)] p-4">
                    <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--success)]" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-foreground">{t(lang, "history.txSuccess")}</h3>
                      <p className="mt-0.5 text-sm text-muted">{result.message}</p>
                      <p className="mt-2 text-sm">
                        <span className="text-xs font-bold text-muted">{t(lang, "history.refCode")}</span>
                        <span className="font-mono font-bold text-[var(--primary)]">{result.code}</span>
                      </p>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--danger-bg)] p-4">
                    <XCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--danger)]" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-foreground">{t(lang, "history.notFoundTitle")}</h3>
                      <p className="mt-0.5 text-sm text-muted">{error}</p>
                      <p className="mt-1 text-sm text-muted">
                        {t(lang, "history.checkAgain")}
                        <Link href="/contact" className="font-bold text-[var(--primary)] hover:underline">
                          contact.gumballz@gmail.com
                        </Link>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <div className="flex items-center gap-2 text-sm font-medium text-muted">
              <Clock aria-hidden="true" className="size-4 text-[var(--primary)]" />
              <span>{t(lang, "history.realtime")}</span>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
