"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Package, RefreshCw, Search, XCircle } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { fetchCmsSettings } from "@/app/lib/cms";
import LoginGate from "@/app/components/LoginGate";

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

const TYPE_LABELS: Record<string, string> = {
  product: "Sản phẩm số",
  key: "Key bản quyền",
  game_account: "Tài khoản game",
  game_account_offer_purchase: "Tài khoản game",
  external_game_account: "Tài khoản game",
  wallet_topup: "Nạp tiền vào ví",
  lucky_wheel_spin_fee: "Vòng quay may mắn",
  lucky_wheel_prize: "Vòng quay may mắn",
};

// Viên trạng thái kiểu Chocode (StatusBadge gốc): h-6, rounded-lg, px-2,
// text-xs font-medium; màu theo map RS của gốc (pending = neutral,
// success/completed = success, failed = neutral vì gốc không có trạng thái failed).
const STATUS_PILL: Record<string, { label: string; pill: string }> = {
  success: { label: "Hoàn thành", pill: "bg-success-bg text-success" },
  pending: { label: "Chờ xử lý", pill: "bg-neutral-bg text-neutral" },
  failed: { label: "Thất bại", pill: "bg-neutral-bg text-neutral" },
};

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function purchaseTitle(purchase: Purchase) {
  return (
    purchase.metadata?.offer_title ||
    purchase.metadata?.product_title ||
    purchase.metadata?.prize_label ||
    "Giao dịch"
  );
}

// Nút phụ kiểu Chocode (trang gốc): h-10, rounded-xl, border, nền surface.
const CHOCODE_BUTTON =
  "inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-button-hover";

// Ô tìm kiếm kiểu Chocode (trang gốc): h-11 (md:h-10), rounded-xl, icon trái.
const CHOCODE_INPUT =
  "h-11 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-3 text-base text-foreground outline-none transition-shadow placeholder:text-muted focus:border-[var(--border-focus)] focus:ring-2 focus:ring-[var(--ring-focus)] md:h-10 md:text-sm";

export default function HistoryPage() {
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
        if (!res.ok || !json.success) throw new Error(json.error || "Không tải được sản phẩm đã mua.");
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
    return purchases.filter((p) => purchaseTitle(p).toLowerCase().includes(q));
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
          message: "Giao dịch đã được ghi nhận thành công.",
          code: searchTerm,
        });
      } else {
        setError("Không tìm thấy giao dịch hoặc giao dịch chưa thành công.");
      }
    } catch {
      setError("Có lỗi xảy ra khi tra cứu.");
    } finally {
      setLookupLoading(false);
    }
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
      <div className="page-in flex flex-col gap-6">
        <h1 className="sr-only">Sản phẩm đã mua</h1>

        {/* Tab chuyển giữa danh sách đã mua (kiểu Chocode) và tra cứu giao dịch (cũ). */}
        <div role="tablist" aria-label="Đã mua và tra cứu" className="flex flex-wrap gap-2">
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
            <Package size={14} /> Đã mua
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
            <Search size={14} /> Tra cứu giao dịch
          </button>
        </div>

        {tab === "purchases" ? (
          <>
            {!authChecked || loading ? (
              <>
                <label className="relative block min-w-0 sm:max-w-md">
                  <span className="sr-only">Tìm sản phẩm đã mua</span>
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm sản phẩm đã mua"
                    className={CHOCODE_INPUT}
                  />
                </label>
                {/* Skeleton kiểu gốc: 4 dòng, mỗi dòng 2 thanh pulse. */}
                <section className="overflow-hidden rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]">
                  <ul className="divide-y divide-border" role="status" aria-label="Đang tải">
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
                title="Sản phẩm đã mua"
                description="Vui lòng đăng nhập để xem sản phẩm đã mua."
                next="/history"
                benefits={["Xem toàn bộ sản phẩm đã mua", "Tải lại file và key đã mua", "Tra cứu trạng thái giao dịch"]}
              />
            ) : (
              <>
                <label className="relative block min-w-0 sm:max-w-md">
                  <span className="sr-only">Tìm sản phẩm đã mua</span>
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Tìm sản phẩm đã mua"
                    className={CHOCODE_INPUT}
                  />
                </label>
                <section className="overflow-hidden rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]">
                  {loadError ? (
                    <div className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
                      <p className="min-w-0 flex-1 text-sm text-muted">Không tải được sản phẩm đã mua.</p>
                      <button type="button" onClick={() => window.location.reload()} className={CHOCODE_BUTTON}>
                        <RefreshCw aria-hidden="true" className="size-4" />
                        Thử lại
                      </button>
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
                      <p className="min-w-0 flex-1 text-sm text-muted">
                        {purchases.length > 0
                          ? "Không tìm thấy sản phẩm nào phù hợp."
                          : "Bạn chưa mua sản phẩm nào."}
                      </p>
                      {purchases.length === 0 && (
                        <Link href="/store" className={CHOCODE_BUTTON}>
                          Xem sản phẩm
                        </Link>
                      )}
                    </div>
                  ) : (
                    <ul className="divide-y divide-border">
                      {filtered.map((p) => {
                        const pill = STATUS_PILL[p.status] ?? STATUS_PILL.pending;
                        const subtitle = [
                          TYPE_LABELS[p.metadata?.type || ""] || "Sản phẩm số",
                          `Số lượng: ${p.metadata?.quantity || 1}`,
                          formatDate(p.created_at),
                        ]
                          .filter(Boolean)
                          .join("  ");
                        return (
                          <li key={p.id}>
                            <Link
                              href="/account"
                              aria-label={`Xem chi tiết: ${purchaseTitle(p)}`}
                              className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 outline-none transition-colors hover:bg-surface-hover sm:px-5"
                            >
                              <span className="min-w-0 flex-1 basis-56">
                                <span className="block truncate text-sm font-medium text-foreground">
                                  {purchaseTitle(p)}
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
                              <span className="text-sm font-medium text-primary">Xem hàng</span>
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
                <h2 className="text-base font-bold text-foreground">Tra cứu giao dịch</h2>
                <p className="mt-1 text-sm text-muted">
                  Nhập mã đơn hàng (GUMZ...) hoặc ID giao dịch để kiểm tra trạng thái
                </p>
                <form onSubmit={handleSearch} className="mt-4">
                  <label className="relative block min-w-0 sm:max-w-md">
                    <span className="sr-only">Mã đơn hàng hoặc ID giao dịch</span>
                    <Search
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                    />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="VD: GUMZ465 hoặc 123456789"
                      className={`${CHOCODE_INPUT} font-mono`}
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={lookupLoading || !searchTerm}
                    className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-4 text-sm font-medium text-white outline-none transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-50"
                  >
                    {lookupLoading ? "Đang tìm..." : "Kiểm tra"}
                  </button>
                </form>

                {result && (
                  <div className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--success-bg)] p-4">
                    <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--success)]" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-foreground">Giao dịch thành công!</h3>
                      <p className="mt-0.5 text-sm text-muted">{result.message}</p>
                      <p className="mt-2 text-sm">
                        <span className="text-xs font-bold text-muted">Mã tham chiếu: </span>
                        <span className="font-mono font-bold text-[var(--primary)]">{result.code}</span>
                      </p>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="mt-4 flex items-start gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--danger-bg)] p-4">
                    <XCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[var(--danger)]" />
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-foreground">Không tìm thấy</h3>
                      <p className="mt-0.5 text-sm text-muted">{error}</p>
                      <p className="mt-1 text-sm text-muted">
                        Vui lòng kiểm tra lại mã giao dịch hoặc liên hệ hỗ trợ qua{" "}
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
              <span>Dữ liệu được cập nhật theo thời gian thực</span>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
