"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronDown, Clock, Copy, Download, Key, Package, RefreshCw, Search, Trash2, XCircle } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { fetchCmsSettings } from "@/app/lib/cms";
import LoginGate from "@/app/components/LoginGate";
import { useLang, t, tf, type Lang } from "@/app/components/language";

// Trang "Đã mua" (/purchases): danh sách sản phẩm đã mua + tab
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
    game_account_delivery?: { username: string; password: string };
    game_account_deliveries?: { username: string; password: string }[];
    generated_key?: string;
    app_id?: string;
    machine_id?: string;
    fulfillment?: string;
    admin_message?: string | null;
  };
  created_at: string;
};

const money = (amount: number) => `${new Intl.NumberFormat("vi-VN").format(amount)}₫`;

// "Đã mua" chỉ hiện sản phẩm đã mua — loại các giao dịch nạp ví / vòng quay
// (wallet_topup, lucky_wheel_spin_fee, lucky_wheel_prize). Lịch sử mua/nạp/rút
// nằm ở tab Lịch sử trong ví (/account).
const TRANSACTION_TYPES = new Set(["wallet_topup", "lucky_wheel_spin_fee", "lucky_wheel_prize"]);
const protectedPurchaseTypes = new Set(["product", "key", "app_license", "game_account", "game_account_offer_purchase", "external_game_account"]);
const canHidePurchase = (purchase: Purchase) => !protectedPurchaseTypes.has(purchase.metadata?.type || "");

function typeLabel(lang: Lang, type?: string): string {
  const map: Record<string, string> = {
    product: t(lang, "history.typeProduct"),
    key: t(lang, "history.typeKey"),
    app_license: t(lang, "history.typeAppLicense"),
    game_account: t(lang, "history.typeGameAccount"),
    game_account_offer_purchase: t(lang, "history.typeGameAccount"),
    external_game_account: t(lang, "history.typeGameAccount"),
    wallet_topup: t(lang, "history.typeWalletTopup"),
    lucky_wheel_spin_fee: t(lang, "history.typeWheel"),
    lucky_wheel_prize: t(lang, "history.typeWheel"),
  };
  return map[type || ""] || t(lang, "history.typeProduct");
}

// Viên trạng thái (StatusBadge gốc): h-6, rounded-lg, px-2,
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
  // Đơn license ứng dụng trong metadata không có tên sản phẩm — tự hiện
  // tên app từ app_id để nhận ra đâu là đơn license trong danh sách.
  if (purchase.metadata?.type === "app_license") {
    const appTitle =
      purchase.metadata?.app_id === "gumballz-tiktok-shop-manager"
        ? "GumballZ TikTok Shop Manager"
        : "GumballZ AI Studio";
    return tf(lang, "history.appLicenseTitle", { app: appTitle });
  }
  // Đơn mua key trong metadata không có tên sản phẩm — tự hiện tên gói từ
  // loại key + số ngày để nhận ra đâu là đơn key trong danh sách.
  if (
    purchase.metadata?.type === "key" &&
    !purchase.metadata?.offer_title &&
    !purchase.metadata?.product_title
  ) {
    return tf(lang, "history.keyTitle", {
      category: purchase.metadata?.category === "roblox" ? "Roblox" : "Mod",
      n: purchase.metadata?.duration_days || 30,
    });
  }
  return (
    purchase.metadata?.offer_title ||
    purchase.metadata?.product_title ||
    purchase.metadata?.prize_label ||
    t(lang, "history.txFallback")
  );
}

// Nút phụ (trang gốc): h-10, rounded-xl, border, nền surface.
const HUB_BUTTON =
  "inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-button-hover";

// Ô tìm kiếm (trang gốc): h-11 (md:h-10), rounded-xl, icon trái.
const HUB_INPUT =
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

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedCredential, setCopiedCredential] = useState("");
  const [keyById, setKeyById] = useState<Record<string, string>>({});
  const [keyBusyId, setKeyBusyId] = useState<string | null>(null);
  const [keyErrorId, setKeyErrorId] = useState<string | null>(null);
  const [hideBusy, setHideBusy] = useState(false);
  const [hideMessage, setHideMessage] = useState("");

  // Đã mua chỉ hiện sản phẩm đã mua (lọc bỏ nạp ví / phí và giải vòng quay).
  const productPurchases = useMemo(
    () => purchases.filter((p) => !TRANSACTION_TYPES.has(p.metadata?.type || "")),
    [purchases],
  );
  const manualReviewOrders = useMemo(
    () => productPurchases.filter((p) => p.metadata?.manual_review_requested && p.status === "pending"),
    [productPurchases],
  );

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return productPurchases;
    return productPurchases.filter((p) => purchaseTitle(p, lang).toLowerCase().includes(q));
  }, [productPurchases, query]);

  function purchaseStatus(p: Purchase): string {
    if (p.metadata?.manual_review_status === "rejected") return t(lang, "wallet.reviewRejected");
    if (p.metadata?.manual_review_requested && p.status === "pending") return t(lang, "wallet.awaitingReview");
    if (p.status === "success")
      return p.metadata?.type === "external_game_account"
        ? p.metadata?.game_account_delivery
          ? t(lang, "wallet.accDelivered")
          : t(lang, "wallet.accPreparing")
        : t(lang, "wallet.paymentConfirmed");
    if (p.status === "failed") return t(lang, "wallet.txFailed");
    return t(lang, "wallet.awaitingPayment");
  }

  async function download(id: string) {
    const { data } = await supabase.auth.getSession();
    const response = await fetch(`/api/product-download?transactionId=${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${data.session?.access_token || ""}` },
      cache: "no-store",
    });
    const result = await response.json();
    if (result.success && result.url) window.location.assign(result.url);
    else alert(result.error || t(lang, "wallet.errDownload"));
  }

  async function copyCredential(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedCredential(key);
      window.setTimeout(() => setCopiedCredential((current) => (current === key ? "" : current)), 1800);
    } catch {
      alert(t(lang, "wallet.copyFail"));
    }
  }

  // Key mua rồi nhưng metadata chưa có generated_key (vd mua bằng ví mà lần
  // lấy key đầu thất bại, hoặc đơn license ứng dụng chưa từng hiện key):
  // gọi lại /api/check-transaction — server sẽ tự tạo key cho đơn đã thành
  // công rồi trả về, chỉ chủ đơn mới lấy được.
  async function fetchKey(purchase: Purchase) {
    if (keyBusyId === purchase.id) return;
    setKeyBusyId(purchase.id);
    setKeyErrorId(null);
    try {
      const { data } = await supabase.auth.getSession();
      const response = await fetch(`/api/check-transaction?id=${encodeURIComponent(purchase.id)}`, {
        headers: { Authorization: `Bearer ${data.session?.access_token || ""}` },
        cache: "no-store",
      });
      const result = await response.json();
      if (typeof result.key === "string" && result.key) {
        setKeyById((current) => ({ ...current, [purchase.id]: result.key }));
        setPurchases((items) =>
          items.map((item) =>
            item.id === purchase.id
              ? { ...item, metadata: { ...item.metadata, generated_key: result.key } }
              : item,
          ),
        );
      } else {
        throw new Error("no key");
      }
    } catch {
      setKeyErrorId(purchase.id);
    } finally {
      setKeyBusyId((current) => (current === purchase.id ? null : current));
    }
  }

  function downloadCommunityAccounts(purchase: Purchase, accounts: { username: string; password: string }[]) {
    const content = accounts
      .map(
        (account, index) =>
          `${tf(lang, "wallet.txtAccount", { n: index + 1 })}\n${t(lang, "wallet.txtUser")} ${account.username}\n${t(lang, "wallet.txtPass")} ${account.password}`,
      )
      .join("\n\n");
    const blob = new Blob(["﻿", `${purchaseTitle(purchase, lang)}\n\n${content}\n`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tai-khoan-${purchase.id.slice(0, 8)}.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function hidePurchase(id: string) {
    if (!window.confirm(t(lang, "wallet.hideItemConfirm"))) return;
    setHideBusy(true);
    setHideMessage("");
    try {
      const { data } = await supabase.auth.getSession();
      const response = await fetch("/api/account/history", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${data.session?.access_token || ""}`, "Content-Type": "application/json" },
        body: JSON.stringify({ type: "transaction", id }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || t(lang, "wallet.errHideHistory"));
      setPurchases((items) => items.filter((item) => item.id !== id));
      setHideMessage(t(lang, "wallet.hidden"));
    } catch (error) {
      setHideMessage(error instanceof Error ? error.message : t(lang, "wallet.errHideHistory"));
    } finally {
      setHideBusy(false);
    }
  }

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

        {/* Tab chuyển giữa danh sách đã mua và tra cứu giao dịch (cũ). */}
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
                    className={HUB_INPUT}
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
                {manualReviewOrders.length > 0 && (
                  <section role="status" aria-live="polite" className="overflow-hidden rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]">
                    <div className="p-4 sm:px-5">
                      <h2 className="text-base font-semibold">{t(lang, "wallet.pendingReviewTitle")}</h2>
                      <p className="mt-1 text-sm leading-6 text-muted">{t(lang, "wallet.pendingReviewDesc")}</p>
                      <ul className="mt-3 divide-y divide-border">
                        {manualReviewOrders.map((purchase) => (
                          <li key={purchase.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                            <span className="font-medium">{purchaseTitle(purchase, lang)}</span>
                            <span className="font-semibold">
                              {money(purchase.amount)} · {t(lang, "wallet.awaitingReview")}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </section>
                )}
                {hideMessage && (
                  <p role="status" className="rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-3 text-sm font-medium">
                    {hideMessage}
                  </p>
                )}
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
                    className={HUB_INPUT}
                  />
                </label>
                <section className="overflow-hidden rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]">
                  {loadError ? (
                    <div className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
                      <p className="min-w-0 flex-1 text-sm text-muted">{t(lang, "history.errLoad")}</p>
                      <button type="button" onClick={() => window.location.reload()} className={HUB_BUTTON}>
                        <RefreshCw aria-hidden="true" className="size-4" />
                        {t(lang, "history.retry")}
                      </button>
                    </div>
                  ) : filtered.length === 0 ? (
                    <div className="flex flex-wrap items-center gap-3 p-4 sm:px-5">
                      <p className="min-w-0 flex-1 text-sm text-muted">
                        {productPurchases.length > 0
                          ? t(lang, "history.noMatch")
                          : t(lang, "history.noPurchases")}
                      </p>
                      {productPurchases.length === 0 && (
                        <Link href="/store" className={HUB_BUTTON}>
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
                        const expanded = expandedId === p.id;
                        return (
                          <li key={p.id}>
                            <button
                              type="button"
                              aria-expanded={expanded}
                              aria-label={tf(lang, "history.viewDetailAria", { title: purchaseTitle(p, lang) })}
                              onClick={() => setExpandedId((current) => (current === p.id ? null : p.id))}
                              className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 p-4 text-left outline-none transition-colors hover:bg-surface-hover sm:px-5"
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
                              <ChevronDown
                                aria-hidden="true"
                                size={16}
                                className={`shrink-0 text-muted transition-transform ${expanded ? "rotate-180" : ""}`}
                              />
                            </button>
                            {expanded && (
                              <div className="border-t border-border bg-background px-4 py-4 sm:px-5">
                                <p className="text-sm text-muted">
                                  {money(p.amount)} · {purchaseStatus(p)}
                                </p>
                                {p.metadata?.type === "app_license" && typeof p.metadata?.machine_id === "string" && p.metadata.machine_id && (
                                  <p className="mt-2 text-sm text-muted">
                                    Machine ID:{" "}
                                    <span className="break-all font-mono font-bold text-foreground">{p.metadata.machine_id}</span>
                                  </p>
                                )}
                                {(p.metadata?.type === "key" || p.metadata?.type === "app_license") && p.status === "success" && (
                                  <div className="mt-3 rounded-2xl border-2 border-purple-300 bg-[var(--surface)] p-4 text-left">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                      <span className="flex items-center gap-2 font-black text-[#a855f7]">
                                        <Key className="h-5 w-5" /> {t(lang, "history.yourKey")}
                                      </span>
                                      {(p.metadata?.generated_key || keyById[p.id]) && (
                                        <button
                                          type="button"
                                          onClick={() => void copyCredential(p.metadata?.generated_key || keyById[p.id] || "", `key-${p.id}`)}
                                          className="inline-flex min-h-9 items-center gap-2 rounded-xl bg-[#a855f7] px-3 py-2 text-xs font-black text-white transition hover:brightness-110"
                                        >
                                          {copiedCredential === `key-${p.id}` ? <CheckCircle2 size={14} /> : <Copy size={14} />}
                                          {copiedCredential === `key-${p.id}` ? t(lang, "keys.copied") : t(lang, "keys.copyKey")}
                                        </button>
                                      )}
                                    </div>
                                    {p.metadata?.generated_key || keyById[p.id] ? (
                                      <p className="mt-3 break-all rounded-xl bg-[var(--background)] p-3 font-mono text-sm font-bold leading-6 ring-1 ring-[var(--border-strong)]">
                                        {p.metadata?.generated_key || keyById[p.id]}
                                      </p>
                                    ) : (
                                      <div className="mt-3">
                                        <button
                                          type="button"
                                          disabled={keyBusyId === p.id}
                                          onClick={() => void fetchKey(p)}
                                          className={HUB_BUTTON}
                                        >
                                          {keyBusyId === p.id ? t(lang, "history.fetchingKey") : t(lang, "history.showKey")}
                                        </button>
                                        {keyErrorId === p.id && (
                                          <p role="status" className="mt-2 text-sm font-bold text-rose-600">{t(lang, "history.keyFetchFail")}</p>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                                {p.metadata?.type === "game_account_offer_purchase" && p.status === "success" && p.metadata?.fulfillment === "manual" && !p.metadata?.game_account_delivery && !p.metadata?.game_account_deliveries && (
                                  <p className="mt-3 rounded-xl bg-[var(--warning-bg)] p-3 text-sm font-semibold leading-6 text-[var(--warning)]">{t(lang, "wallet.waitingAdminDelivery")}</p>
                                )}
                                {p.status === "success" && typeof p.metadata?.admin_message === "string" && p.metadata.admin_message && (
                                  <p className="mt-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3 text-sm leading-6"><b>{t(lang, "wallet.adminMessage")}</b> {p.metadata.admin_message}</p>
                                )}
                                {p.status === "success" && p.metadata?.game_account_delivery && (
                                  <div className="mt-3 w-fit max-w-full rounded-xl border border-[var(--border-strong)] bg-surface p-3 text-sm">
                                    <p>
                                      <b>{t(lang, "wallet.accountLabel")}</b>{" "}
                                      <span className="break-all font-mono">{p.metadata.game_account_delivery.username}</span>
                                    </p>
                                    <p className="mt-1">
                                      <b>{t(lang, "wallet.passwordLabel")}</b>{" "}
                                      <span className="break-all font-mono">{p.metadata.game_account_delivery.password}</span>
                                    </p>
                                  </div>
                                )}
                                {p.status === "success" && p.metadata?.game_account_deliveries && (
                                  <section className="mt-4 w-full rounded-2xl border border-[var(--border-strong)] bg-surface p-4 sm:p-5">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                      <div>
                                        <h3 className="font-bold text-[var(--primary)]">
                                          {t(lang, "wallet.deliveredAccounts")}{" "}
                                          <span className="ml-1 rounded-full bg-[var(--primary-light)] px-2 py-0.5 text-xs">
                                            {p.metadata.game_account_deliveries.length}
                                          </span>
                                        </h3>
                                        <p className="mt-1 text-xs text-muted">{t(lang, "wallet.deliveredDesc")}</p>
                                      </div>
                                      {p.metadata?.offer_type === "community" && (
                                        <button
                                          type="button"
                                          onClick={() => downloadCommunityAccounts(p, p.metadata?.game_account_deliveries || [])}
                                          className="neo-button-secondary min-h-9 px-3 py-2 text-xs"
                                        >
                                          <Download size={15} />
                                          {t(lang, "wallet.downloadTxt")}
                                        </button>
                                      )}
                                    </div>
                                    <details className="mt-3">
                                      <summary className="w-fit cursor-pointer rounded-lg px-1 py-1 text-sm font-bold text-[var(--primary)] underline underline-offset-2">
                                        {t(lang, "wallet.viewAccounts")}
                                      </summary>
                                      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                                        {p.metadata.game_account_deliveries.map((account, index) => (
                                          <article key={`${p.id}-${index}`} className="min-w-0 rounded-xl border border-border-strong bg-background p-3">
                                            <div className="mb-2 flex items-center justify-between gap-2">
                                              <p className="text-xs font-bold text-[var(--primary)]">
                                                {tf(lang, "wallet.accountN", { n: index + 1 })}
                                              </p>
                                              <button
                                                type="button"
                                                onClick={() => void copyCredential(`TK: ${account.username}\nMK: ${account.password}`, `${p.id}-${index}-all`)}
                                                className="inline-flex items-center gap-1 text-[11px] font-bold text-muted hover:text-[var(--primary)]"
                                              >
                                                <Copy size={13} />
                                                {copiedCredential === `${p.id}-${index}-all` ? t(lang, "wallet.copied") : t(lang, "wallet.copyAccount")}
                                              </button>
                                            </div>
                                            <div className="space-y-2">
                                              <div className="flex min-w-0 items-center gap-2">
                                                <b className="w-8 shrink-0 text-xs">TK</b>
                                                <code className="min-w-0 flex-1 break-all rounded-lg bg-[var(--secondary)] px-2 py-1.5 text-xs">{account.username}</code>
                                                <button
                                                  type="button"
                                                  aria-label={tf(lang, "wallet.copyUsernameAria", { n: index + 1 })}
                                                  onClick={() => void copyCredential(account.username, `${p.id}-${index}-username`)}
                                                  className="grid size-8 shrink-0 place-items-center rounded-lg border border-border-strong hover:bg-surface"
                                                >
                                                  {copiedCredential === `${p.id}-${index}-username` ? "✓" : <Copy size={14} />}
                                                </button>
                                              </div>
                                              <div className="flex min-w-0 items-center gap-2">
                                                <b className="w-8 shrink-0 text-xs">MK</b>
                                                <code className="min-w-0 flex-1 break-all rounded-lg bg-[var(--secondary)] px-2 py-1.5 text-xs">{account.password}</code>
                                                <button
                                                  type="button"
                                                  aria-label={tf(lang, "wallet.copyPasswordAria", { n: index + 1 })}
                                                  onClick={() => void copyCredential(account.password, `${p.id}-${index}-password`)}
                                                  className="grid size-8 shrink-0 place-items-center rounded-lg border border-border-strong hover:bg-surface"
                                                >
                                                  {copiedCredential === `${p.id}-${index}-password` ? "✓" : <Copy size={14} />}
                                                </button>
                                              </div>
                                            </div>
                                          </article>
                                        ))}
                                      </div>
                                    </details>
                                  </section>
                                )}
                                <div className="mt-3 flex flex-wrap gap-2">
                                  {p.status === "success" && p.metadata?.type === "product" && (
                                    <button type="button" onClick={() => void download(p.id)} className={HUB_BUTTON}>
                                      <Download size={15} /> {t(lang, "wallet.downloadProduct")}
                                    </button>
                                  )}
                                  {canHidePurchase(p) && (
                                    <button
                                      type="button"
                                      disabled={hideBusy}
                                      onClick={() => void hidePurchase(p.id)}
                                      aria-label={t(lang, "wallet.deleteTx")}
                                      className="grid size-10 place-items-center rounded-lg border border-border-strong hover:bg-rose-100 disabled:opacity-50"
                                    >
                                      <Trash2 size={15} />
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}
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
            {/* Tra cứu giao dịch: logic cũ, chỉ đổi giao diện sang ngôn ngữ thẻ chung. */}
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
                      className={`${HUB_INPUT} font-mono`}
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
