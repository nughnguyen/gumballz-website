"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/app/utils/supabaseClient";
import LoginGate from "@/app/components/LoginGate";
import { extractPayosQrContent } from "@/app/utils/payosQrContent";
import { useLang, t, tf, type Lang } from "@/app/components/language";
import { ArrowDownToLine, ArrowUpRight, Banknote, Check, CheckCircle2, Clock, Copy, CreditCard, Download, ExternalLink, Gamepad2, Info, Landmark, LifeBuoy, Loader2, LogOut, MessageSquare, PackageCheck, Plus, RefreshCw, RotateCcw, Search, ShieldCheck, Trash2, User, Wallet } from "lucide-react";

type Purchase = { id: string; amount: number; status: string; metadata: { type?: string; category?: string; duration_days?: number; product_title?: string; offer_title?: string; prize_type?: string; prize_amount?: number; prize_label?: string; quantity?:number; offer_type?:string; manual_review_requested?: boolean; manual_review_status?: string; game_account_delivery?: { username: string; password: string }; game_account_deliveries?:{username:string;password:string}[] }; created_at: string };
type LedgerEntry = { id: string; amount: number; entry_type: string; description: string | null; created_at: string };
type PurchasedDownload = { transaction_id: string; title: string; created_at: string };
const protectedPurchaseTypes = new Set(["product", "key", "game_account", "game_account_offer_purchase", "external_game_account"]);
const canHidePurchase = (purchase: Purchase) => !protectedPurchaseTypes.has(purchase.metadata?.type || "");
const money = (amount: number) => `${new Intl.NumberFormat("vi-VN").format(amount)}₫`;
function entryLabel(lang: Lang, type: string): string {
  const map: Record<string, string> = {
    topup: t(lang, "wallet.entryTopup"),
    purchase: t(lang, "wallet.entryPurchase"),
    refund: t(lang, "wallet.entryRefund"),
    withdraw: t(lang, "wallet.entryWithdraw"),
    fee: t(lang, "wallet.entryFee"),
    adjustment: t(lang, "wallet.entryAdjustment"),
  };
  return map[type] || type;
}

// ── Nạp xu Minecraft / Coiz Discord: gói + rank lấy y hệt trang /store/coiz ──
// TẠM TẮT nạp game trong ví theo yêu cầu 29/11 — đổi thành true để bật lại
// (sau này nối CMS). Khi tắt, tab + form Coiz Discord / xu Minecraft bị ẩn;
// logic + form vẫn nằm trong file nên bật lại không cần viết lại.
const WALLET_GAME_TOPUPS_ENABLED = false;
const MC_PACKAGES = [
  { id: "20k", label: "20.000đ", vnd: 20000, xu: 20000 },
  { id: "50k", label: "50.000đ", vnd: 50000, xu: 50000 },
  { id: "100k", label: "100.000đ", vnd: 100000, xu: 110000 },
  { id: "200k", label: "200.000đ", vnd: 200000, xu: 240000 },
  { id: "500k", label: "500.000đ", vnd: 500000, xu: 650000 },
];
const MC_AUTO_RANKS = [
  { vnd: 50000, rank: "VIP", color: "#f59e0b" },
  { vnd: 150000, rank: "VIP+", color: "#f97316" },
  { vnd: 350000, rank: "LEGEND", color: "#ef4444" },
  { vnd: 700000, rank: "GOD", color: "#a855f7" },
];
type McStep = "form" | "qr" | "done";
type McOrderInfo = { orderId: string; orderCode: string; amount: number; rewardXu: number; playerName: string; qrUrl: string; expiry: number; bankId: string; accountNo: string; accountName: string };
const DISCORD_QUICK_AMOUNTS = [
  { label: "10k", value: "10000" },
  { label: "20k", value: "20000" },
  { label: "50k", value: "50000" },
  { label: "100k", value: "100000" },
];

export default function AccountPage() {
  const lang = useLang();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [ready, setReady] = useState(false);
  const [authState, setAuthState] = useState<"loading" | "guest" | "user">("loading");
  const [isAdmin, setIsAdmin] = useState(false);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [balance, setBalance] = useState(0);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [purchasedDownloads, setPurchasedDownloads] = useState<PurchasedDownload[]>([]);
  const [amount, setAmount] = useState(50000);
  const [walletMessage, setWalletMessage] = useState("");
  const [walletBusy, setWalletBusy] = useState(false);
  const [copiedCredential, setCopiedCredential] = useState("");
  const [historyBusy, setHistoryBusy] = useState(false);
  const [historyMessage, setHistoryMessage] = useState("");
  const [historyRefreshing, setHistoryRefreshing] = useState(false);
  // Bố cục ví kiểu Chocode: tab Nạp tiền / Rút tiền / Lịch sử.
  const [walletTab, setWalletTab] = useState<"deposit" | "withdraw" | "history">("deposit");
  const [depositSub, setDepositSub] = useState<"wallet" | "discord" | "minecraft">("wallet");
  const [historyQuery, setHistoryQuery] = useState("");
  const [historyFilter, setHistoryFilter] = useState<"all" | "topup" | "purchase" | "refund" | "withdraw" | "fee">("all");
  // Form rút tiền (chưa có backend — chỉ giao diện + thông báo).
  const [withdrawBank, setWithdrawBank] = useState("");
  const [withdrawAccount, setWithdrawAccount] = useState("");
  const [withdrawHolder, setWithdrawHolder] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState(0);
  const [withdrawMessage, setWithdrawMessage] = useState("");
  const [usdtAmount, setUsdtAmount] = useState(0);
  const [bankQuery, setBankQuery] = useState("");
  const [bankOpen, setBankOpen] = useState(false);
  const BANKS = ["Vietcombank", "BIDV", "VietinBank", "Agribank", "Techcombank", "MB Bank", "ACB", "VPBank", "TPBank", "Sacombank", "SHB", "HDBank"];
  const bankOptions = BANKS.filter((b) => b.toLowerCase().includes(bankQuery.trim().toLowerCase()));

  // ── Nạp Coiz Discord (form + API y hệt /store/coiz) ──
  const [discordId, setDiscordId] = useState("");
  const [discordAmount, setDiscordAmount] = useState("");
  const [discordBusy, setDiscordBusy] = useState(false);
  const [discordMessage, setDiscordMessage] = useState("");

  // ── Nạp xu Minecraft (form + API + QR + polling y hệt /store/coiz) ──
  const [mcPlayerName, setMcPlayerName] = useState("");
  const [mcSelectedPkg, setMcSelectedPkg] = useState<typeof MC_PACKAGES[0] | null>(null);
  const [mcCustomAmount, setMcCustomAmount] = useState("");
  const [mcUseCustom, setMcUseCustom] = useState(false);
  const [mcStep, setMcStep] = useState<McStep>("form");
  const [mcOrder, setMcOrder] = useState<McOrderInfo | null>(null);
  const [mcClaimCode, setMcClaimCode] = useState<string | null>(null);
  const [mcTimeLeft, setMcTimeLeft] = useState<number | null>(null);
  const [mcPollStatus, setMcPollStatus] = useState<"waiting" | "success" | "expired">("waiting");
  const [mcPayosUrl, setMcPayosUrl] = useState("");
  const [mcPayosQrCode, setMcPayosQrCode] = useState("");
  const [mcPayosLoading, setMcPayosLoading] = useState(false);
  const [mcPayosError, setMcPayosError] = useState("");
  const [mcReviewRequested, setMcReviewRequested] = useState(false);
  const [mcReviewBusy, setMcReviewBusy] = useState(false);
  const [mcReviewMessage, setMcReviewMessage] = useState("");
  const [mcBusy, setMcBusy] = useState(false);
  const [mcMessage, setMcMessage] = useState("");
  const [mcCopied, setMcCopied] = useState("");

  function submitWithdraw(event: FormEvent) {
    event.preventDefault();
    if (!withdrawBank || !withdrawAccount.trim() || !withdrawHolder.trim() || withdrawAmount <= 0) {
      setWithdrawMessage(t(lang, "wallet.withdrawInvalid"));
      return;
    }
    setWithdrawMessage(t(lang, "wallet.withdrawSoon"));
  }

  // Số liệu thật từ dữ liệu đã tải: chờ xử lý = tổng đơn đang chờ;
  // tổng nạp / đã chi tiêu = tổng các mục ví tương ứng.
  const pendingTotal = purchases.filter((p) => p.status === "pending").reduce((sum, p) => sum + (p.amount || 0), 0);
  const totalTopup = ledger.filter((e) => e.entry_type === "topup").reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalSpent = ledger.filter((e) => e.entry_type === "purchase").reduce((sum, e) => sum + (e.amount || 0), 0);
  const filteredLedger = ledger.filter((e) => {
    const typeOk = historyFilter === "all" ? true : e.entry_type === historyFilter;
    const q = historyQuery.trim().toLowerCase();
    const textOk = !q || (e.description || "").toLowerCase().includes(q) || e.entry_type.toLowerCase().includes(q);
    return typeOk && textOk;
  });

  // Làm mới lịch sử ví từ API thật (/api/wallet).
  async function refreshHistory() {
    setHistoryRefreshing(true);
    setHistoryMessage("");
    try {
      const { data } = await supabase.auth.getSession();
      const response = await fetch("/api/wallet", { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || t(lang, "wallet.errHistory"));
      setBalance(Number(result.balance) || 0);
      setLedger(result.ledger || []);
    } catch (error) {
      setHistoryMessage(error instanceof Error ? error.message : t(lang, "wallet.errHistory"));
    } finally {
      setHistoryRefreshing(false);
    }
  }

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) { if (active) setAuthState("guest"); return; }
      if (active) setEmail(data.user.email || "");
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) { if (active) setAuthState("guest"); return; }
      const headers = { Authorization: `Bearer ${token}` };
      const [purchasesResponse, walletResponse, downloadsResponse, adminResponse] = await Promise.all([
        fetch("/api/account/purchases", { headers, cache: "no-store" }),
        fetch("/api/wallet", { headers, cache: "no-store" }),
        fetch("/api/account/downloads", { headers, cache: "no-store" }),
        fetch("/api/admin/session", { headers, cache: "no-store" }),
      ]);
      const [purchaseData, walletData, downloadsData] = await Promise.all([purchasesResponse.json(), walletResponse.json(), downloadsResponse.json()]);
      if (active) {
        if (purchaseData.success) setPurchases(purchaseData.data || []);
        if (walletData.success) { setBalance(Number(walletData.balance) || 0); setLedger(walletData.ledger || []); }
        if (downloadsData.success) setPurchasedDownloads(downloadsData.data || []);
        setIsAdmin(adminResponse.ok);
        setAuthState("user");
        setReady(true);
      }
    })();
    return () => { active = false; };
  }, []);

  // Đếm ngược 10 phút cho QR Minecraft (y hệt /store/coiz).
  useEffect(() => {
    if (!mcOrder || mcStep !== "qr" || mcPollStatus !== "waiting") return;
    const tick = setInterval(() => {
      setMcTimeLeft((prev) => {
        if (prev === null) return 600;
        if (prev <= 0) { setMcPollStatus("expired"); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [mcOrder, mcStep, mcPollStatus]);

  // Poll trạng thái thanh toán Minecraft mỗi 4s (y hệt /store/coiz).
  useEffect(() => {
    if (!mcOrder || mcStep !== "qr" || mcPollStatus !== "waiting") return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/minecraft/claim-status?orderId=${mcOrder.orderId}`);
        const data = await res.json();
        if (data.createdAt && data.serverTime) {
          const expiryMs = data.createdAt + 10 * 60 * 1000;
          const diff = expiryMs - data.serverTime;
          if (diff <= 0) { setMcPollStatus("expired"); setMcTimeLeft(0); }
          else setMcTimeLeft(Math.floor(diff / 1000));
        }
        if (data.success && data.status === "paid") {
          setMcClaimCode(data.claimCode);
          setMcPollStatus("success");
          setMcStep("done");
          clearInterval(interval);
        }
      } catch { /* ignore */ }
    }, 4000);
    return () => clearInterval(interval);
  }, [mcOrder, mcStep, mcPollStatus]);

  async function signOut() { await supabase.auth.signOut(); location.assign("/"); }

  async function hideHistory(type: "transaction" | "wallet" | "all", id?: string) {
    const prompt = id ? t(lang, "wallet.hideItemConfirm") : type === "all" ? t(lang, "wallet.hideAllConfirm") : type === "transaction" ? t(lang, "wallet.hideTxConfirm") : t(lang, "wallet.hideWalletConfirm");
    if (!window.confirm(prompt)) return;
    setHistoryBusy(true);
    setHistoryMessage("");
    try {
      const { data } = await supabase.auth.getSession();
      const response = await fetch("/api/account/history", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${data.session?.access_token || ""}`, "Content-Type": "application/json" },
        body: JSON.stringify({ type, id }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || t(lang, "wallet.errHideHistory"));
      if (type === "transaction" || type === "all") setPurchases(items => id ? items.filter(item => item.id !== id) : items.filter(item => !canHidePurchase(item)));
      if (type === "wallet" || type === "all") setLedger(items => id ? items.filter(item => item.id !== id) : []);
      setHistoryMessage(t(lang, "wallet.hidden"));
    } catch (error) {
      setHistoryMessage(error instanceof Error ? error.message : t(lang, "wallet.errHideHistory"));
    } finally {
      setHistoryBusy(false);
    }
  }

  async function topUp(event: FormEvent) {
    event.preventDefault(); setWalletBusy(true); setWalletMessage("");
    try {
      const { data } = await supabase.auth.getSession();
      const response = await fetch("/api/wallet", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ amount }) });
      const result = await response.json();
      if (!response.ok || !result.success) { setWalletMessage(result.error || t(lang, "wallet.errTopupTx")); return; }
      location.assign(`/payment?amount=${result.amount}&content=${encodeURIComponent(result.content)}&method=Banking&expiry=${result.expiry}&txId=${encodeURIComponent(result.id)}`);
    } catch { setWalletMessage(t(lang, "keys.errServer")); }
    finally { setWalletBusy(false); }
  }

  // Nạp Coiz Discord — validation + POST /api/create-transaction y hệt /store/coiz.
  async function handleDiscordDeposit() {
    const recipientId = discordId.trim();
    if (!/^\d{17,20}$/.test(recipientId)) { setDiscordMessage(t(lang, "coiz.invalidDiscordId")); return; }
    const amountNum = Number(discordAmount);
    if (!Number.isSafeInteger(amountNum) || amountNum < 1000 || amountNum > 10000000) { setDiscordMessage(t(lang, "coiz.amountRange")); return; }
    setDiscordBusy(true); setDiscordMessage("");
    try {
      const content = `GUMZ${recipientId}`;
      const res = await fetch("/api/create-transaction", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amountNum, userId: recipientId, content, method: "Banking", metadata: { type: "deposit" } }),
      });
      const data = await res.json();
      if (data.success) {
        const expiry = Math.floor(Date.now() / 1000) + 600;
        router.push(`/payment?amount=${amountNum}&content=${content}&method=Banking&expiry=${expiry}&txId=${data.id}`);
      } else setDiscordMessage(`${t(lang, "keys.errorPrefix")} ${data.error || t(lang, "keys.errTx")}`);
    } catch { setDiscordMessage(t(lang, "coiz.connErr")); }
    finally { setDiscordBusy(false); }
  }

  // Nạp xu Minecraft — validation + POST /api/minecraft/web-order y hệt /store/coiz.
  const getMcAmount = () => (mcUseCustom ? parseInt(mcCustomAmount) || 0 : mcSelectedPkg?.vnd || 0);
  const getMcRewardXu = () => (mcUseCustom ? parseInt(mcCustomAmount) || 0 : mcSelectedPkg?.xu || 0);
  const fmtVnd = (n: number) => `${n.toLocaleString("vi-VN")}đ`;
  const fmtTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  async function handleMcSubmit() {
    if (!/^[A-Za-z0-9_]{3,16}$/.test(mcPlayerName.trim())) { setMcMessage(t(lang, "coiz.invalidMcName")); return; }
    const amt = getMcAmount();
    if (amt < 10000) { setMcMessage(t(lang, "coiz.minAmount")); return; }
    setMcBusy(true); setMcMessage("");
    try {
      const res = await fetch("/api/minecraft/web-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName: mcPlayerName.trim(), amountVnd: amt, rewardXu: getMcRewardXu() }),
      });
      const data = await res.json();
      if (data.success) {
        setMcOrder(data);
        setMcPayosUrl(""); setMcPayosError(""); setMcReviewRequested(false); setMcReviewMessage("");
        setMcStep("qr"); setMcPollStatus("waiting");
      } else setMcMessage(`${t(lang, "keys.errorPrefix")} ${data.error || t(lang, "coiz.errMcOrder")}`);
    } catch { setMcMessage(t(lang, "coiz.connErr")); }
    finally { setMcBusy(false); }
  }

  // Link payOS chỉ tạo khi người mua bấm nút — y hệt /store/coiz.
  async function requestMcPayosLink() {
    if (!mcOrder || mcPayosLoading || mcPayosUrl) return;
    setMcPayosLoading(true); setMcPayosError("");
    try {
      const response = await fetch("/api/payment/create-payos-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: mcOrder.orderId, content: mcOrder.orderCode }),
      });
      const link = await response.json();
      if (response.ok && link.success && link.payable && typeof link.checkoutUrl === "string") {
        setMcPayosUrl(link.checkoutUrl);
        if (typeof link.qrCode === "string") setMcPayosQrCode(link.qrCode);
      } else if (!response.ok) setMcPayosError(link.error || t(lang, "pay.payosNotReady"));
    } catch { setMcPayosError(t(lang, "pay.payosConnErr")); }
    finally { setMcPayosLoading(false); }
  }

  async function requestMinecraftReview() {
    if (!mcOrder) return;
    setMcReviewBusy(true); setMcReviewMessage("");
    try {
      const response = await fetch("/api/payment/manual-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transactionId: mcOrder.orderId, content: mcOrder.orderCode }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || t(lang, "coiz.errReview"));
      setMcReviewRequested(true);
      setMcReviewMessage(t(lang, "coiz.reviewSent"));
    } catch (error) {
      setMcReviewMessage(error instanceof Error ? error.message : t(lang, "coiz.errReview"));
    } finally { setMcReviewBusy(false); }
  }

  async function handleDownloadQR() {
    if (!mcOrder) return;
    try {
      const res = await fetch(mcOrder.qrUrl);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `QR-${mcOrder.orderCode}.png`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch { setMcMessage(t(lang, "coiz.errQr")); }
  }

  function handleMcCopy(text: string, key: string) {
    void navigator.clipboard.writeText(text);
    setMcCopied(key);
    window.setTimeout(() => setMcCopied(""), 2000);
  }

  const displayMcCode = mcOrder ? (mcPayosQrCode ? (extractPayosQrContent(mcPayosQrCode) ?? mcOrder.orderCode) : mcOrder.orderCode) : "";

  async function download(id: string) {
    const { data } = await supabase.auth.getSession();
    const response = await fetch(`/api/product-download?transactionId=${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, cache: "no-store" });
    const result = await response.json();
    if (result.success && result.url) window.location.assign(result.url); else alert(result.error || t(lang, "wallet.errDownload"));
  }

  async function copyCredential(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedCredential(key);
      window.setTimeout(() => setCopiedCredential((current) => current === key ? "" : current), 1800);
    } catch {
      alert(t(lang, "wallet.copyFail"));
    }
  }

  function downloadCommunityAccounts(purchase: Purchase, accounts: { username: string; password: string }[]) {
    const content = accounts.map((account, index) => `${tf(lang, "wallet.txtAccount", { n: index + 1 })}\n${t(lang, "wallet.txtUser")} ${account.username}\n${t(lang, "wallet.txtPass")} ${account.password}`).join("\n\n");
    const blob = new Blob(["\uFEFF", `${purchaseTitle(purchase)}\n\n${content}\n`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tai-khoan-${purchase.id.slice(0, 8)}.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const manualReviewOrders = purchases.filter((purchase) => purchase.metadata?.manual_review_requested && purchase.status === "pending");
  const purchaseTitle = (purchase: Purchase) => `${purchase.metadata?.offer_title || purchase.metadata?.product_title || purchase.metadata?.prize_label || t(lang, "wallet.txFallback")}${(purchase.metadata?.quantity||1)>1?tf(lang, "wallet.qtyAccounts", { n: purchase.metadata.quantity || 1 }):""}`
    || (purchase.metadata?.type === "key" ? tf(lang, "wallet.keyTitle", { category: purchase.metadata.category || "license", days: purchase.metadata.duration_days || "" }) : purchase.metadata?.type === "wallet_topup" ? t(lang, "wallet.topupDesc") : t(lang, "wallet.digitalProduct"));

  // Class thẻ kiểu Chocode gốc: rounded-2xl bg-surface shadow-card ring-1 ring-card
  // (shadow-card / ring-card chưa có trong globals.css của repo nên dùng token var tương đương).
  const card = "rounded-2xl bg-surface p-6 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)] sm:p-8";
  const cardSm = "rounded-2xl bg-surface p-5 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]";
  const chip = "flex min-h-11 items-center justify-center rounded-xl border border-border-strong bg-surface px-3 text-sm font-bold transition hover:bg-button-hover";
  const chipActive = "border-transparent bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]";

  if (authState === "loading") {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        <div className="page-in flex flex-col gap-6" aria-label={t(lang, "wallet.loading")}>
          <div className="h-7 w-40 animate-pulse rounded-lg bg-skeleton" />
          <div className="h-4 w-64 animate-pulse rounded-lg bg-skeleton" />
          <div className={`${card} animate-pulse`}><div className="h-8 w-48 rounded-lg bg-skeleton" /><div className="mt-4 h-4 w-3/4 rounded-lg bg-skeleton" /></div>
          <div className={`${card} animate-pulse`}><div className="h-5 w-1/2 rounded-lg bg-skeleton" /><div className="mt-3 h-4 w-2/3 rounded-lg bg-skeleton" /></div>
        </div>
      </main>
    );
  }

  // Login-gate y hệt gốc Chocode /wallet (chỉ đổi tên + link đăng nhập GumballZ).
  if (authState === "guest") {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        <div className="page-in flex flex-col gap-6">
          <LoginGate
            icon={Wallet}
            title="Ví GumballZ Hub"
            description={t(lang, "wallet.gateDesc")}
            next="/account"
            benefits={[t(lang, "wallet.gateB1"), t(lang, "wallet.gateB2"), t(lang, "wallet.gateB3")]}
          />
        </div>
      </main>
    );
  }

  return (
  <main className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
  <div className="page-in flex flex-col gap-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{t(lang, "wallet.title")}</h1>
        <p className="mt-1 break-all text-sm text-muted">{ready ? tf(lang, "wallet.greeting", { email }) : t(lang, "wallet.loadingAccount")}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {isAdmin && <Link href="/admin" className="neo-button"><ShieldCheck size={17} /> {t(lang, "wallet.openAdmin")} <ArrowUpRight size={16} /></Link>}
        <button type="button" onClick={signOut} className="neo-button-secondary"><LogOut size={16} /> {t(lang, "menu.logout")}</button>
      </div>
    </div>

    {manualReviewOrders.length > 0 && <section role="status" aria-live="polite" className={card}><h2 className="text-base font-semibold">{t(lang, "wallet.pendingReviewTitle")}</h2><p className="mt-1 text-sm leading-6 text-muted">{t(lang, "wallet.pendingReviewDesc")}</p><ul className="mt-3 divide-y divide-border">{manualReviewOrders.map((purchase) => <li key={purchase.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="font-medium">{purchaseTitle(purchase)}</span><span className="font-semibold">{money(purchase.amount)} · {t(lang, "wallet.awaitingReview")}</span></li>)}</ul></section>}

    {/* Tổng quan ví: 2 cột Khả dụng / Chờ xử lý + 3 nút hành động */}
    <section className={card}>
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">{t(lang, "wallet.available")}</p>
          <p className="mt-2 break-words text-2xl font-bold tabular-nums sm:text-3xl">{money(balance)}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">{t(lang, "wallet.pending")}</p>
          <p className="mt-2 break-words text-2xl font-bold tabular-nums sm:text-3xl">{money(pendingTotal)}</p>
          <p className="mt-2 text-sm text-muted">{t(lang, "wallet.pendingDesc")}</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/contact" className="neo-button-secondary"><LifeBuoy size={16} /> {t(lang, "wallet.topupSupport")}</Link>
        <button type="button" onClick={() => setWalletTab("withdraw")} className="neo-button-secondary"><ArrowDownToLine size={16} /> {t(lang, "wallet.withdraw")}</button>
        <button type="button" onClick={() => { setWalletTab("deposit"); setDepositSub("wallet"); }} className="neo-button"><Plus size={16} /> {t(lang, "wallet.topup")}</button>
      </div>
    </section>

    {/* Dải thống kê 3 cột */}
    <section className="grid gap-3 sm:grid-cols-3">
      <div className={cardSm}>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{t(lang, "wallet.totalTopup")}</p>
        <p className="mt-2 break-words text-xl font-bold tabular-nums">{money(totalTopup)}</p>
      </div>
      <div className={cardSm}>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{t(lang, "wallet.totalSpent")}</p>
        <p className="mt-2 break-words text-xl font-bold tabular-nums">{money(totalSpent)}</p>
      </div>
      <div className={cardSm}>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted">{t(lang, "wallet.historyTitle")}</p>
        <p className="mt-2 text-xl font-bold tabular-nums">{tf(lang, "wallet.txCount", { n: ledger.length })}</p>
        <button type="button" onClick={() => setWalletTab("history")} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-[var(--primary)] hover:underline">{t(lang, "wallet.viewAll")} <ArrowUpRight size={15} /></button>
      </div>
    </section>

    {/* Tab viên thuốc */}
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={t(lang, "wallet.walletTabAria")}>
      {([["deposit", t(lang, "wallet.tabDeposit")], ["withdraw", t(lang, "wallet.tabWithdraw")], ["history", t(lang, "wallet.tabHistory")]] as const).map(([value, label]) => (
        <button key={value} type="button" role="tab" aria-selected={walletTab === value} onClick={() => setWalletTab(value)} className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-bold transition ${walletTab === value ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border border-border-strong bg-surface hover:bg-button-hover"}`}>{label}</button>
      ))}
    </div>

    {walletTab === "deposit" && (
      <div className="flex flex-col gap-5">
        {/* Mục nạp trong tab Nạp tiền: ví (+ Coiz Discord / xu Minecraft khi bật WALLET_GAME_TOPUPS_ENABLED; mục Roblox đã xoá 29/11) */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t(lang, "wallet.depositTabAria")}>
          {([
            ["wallet", "Ví GumballZ", Wallet],
            ["discord", "Coiz Discord", MessageSquare],
            ["minecraft", t(lang, "wallet.mcTab"), Gamepad2],
          ] as const).filter(([value]) => value === "wallet" || WALLET_GAME_TOPUPS_ENABLED).map(([value, label, Icon]) => (
            <button key={value} type="button" role="tab" aria-selected={depositSub === value} onClick={() => setDepositSub(value)} className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-bold transition ${depositSub === value ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border border-border-strong bg-surface hover:bg-button-hover"}`}><Icon size={15} />{label}</button>
          ))}
        </div>

        {depositSub === "wallet" && (
          <section className="grid items-start gap-5 lg:grid-cols-2">
            <form onSubmit={topUp} className={card}>
              <h2 className="flex items-center gap-2 text-base font-semibold"><CreditCard size={19} className="text-[var(--primary)]" /> {t(lang, "wallet.vietqrTitle")}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{t(lang, "wallet.vietqrDesc")}</p>
              <div className="mt-5 flex flex-wrap gap-2">{[50000, 100000, 200000, 500000, 1000000, 2000000].map((value) => <button key={value} type="button" aria-pressed={amount === value} onClick={() => setAmount(value)} className={`${chip} ${amount === value ? chipActive : ""}`}>{money(value)}</button>)}</div>
              <label htmlFor="wallet-amount" className="mt-5 block text-sm font-semibold">{t(lang, "wallet.customAmount")}</label>
              <input id="wallet-amount" type="number" min={10000} max={20000000} step={1000} value={amount} onChange={(event) => setAmount(Number(event.target.value))} className="neo-field mt-2" />
              <div className="mt-3 flex flex-wrap gap-2">
                {[50000, 100000, 500000].map((step) => <button key={step} type="button" onClick={() => setAmount((v) => v + step)} className="neo-button-secondary min-h-9 px-3 py-1.5 text-xs">+{money(step)}</button>)}
                <button type="button" onClick={() => setAmount(50000)} className="neo-button-secondary min-h-9 px-3 py-1.5 text-xs"><RotateCcw size={13} /> {t(lang, "wallet.reset")}</button>
              </div>
              <button type="submit" disabled={walletBusy} className="neo-button mt-5 w-full">{walletBusy ? t(lang, "wallet.creatingTx") : tf(lang, "wallet.createQr", { amount: money(amount) })}<ArrowUpRight size={17} /></button>
              {walletMessage && <p role="status" className="mt-3 rounded-xl border border-border-strong bg-background p-3 text-sm font-medium">{walletMessage}</p>}
            </form>

            <div className={`${card} opacity-90`}>
              <h2 className="flex items-center gap-2 text-base font-semibold"><Banknote size={19} className="text-[var(--primary)]" /> {t(lang, "wallet.usdtTitle")}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{t(lang, "wallet.usdtDesc")}</p>
              <button type="button" disabled className="neo-button-secondary mt-5 w-full cursor-not-allowed opacity-60"><RefreshCw size={16} /> {t(lang, "wallet.usdtRateSoon")}</button>
              <div className="mt-5 flex flex-wrap gap-2">{[5, 10, 20, 50, 100, 200].map((value) => <button key={value} type="button" aria-pressed={usdtAmount === value} onClick={() => setUsdtAmount(value)} className={`${chip} ${usdtAmount === value ? chipActive : ""}`}>{value} USDT</button>)}</div>
              <label htmlFor="usdt-amount" className="mt-5 block text-sm font-semibold">{t(lang, "wallet.usdtOther")}</label>
              <input id="usdt-amount" type="number" min={5} step={1} value={usdtAmount} onChange={(event) => setUsdtAmount(Number(event.target.value))} className="neo-field mt-2" disabled />
              <p className="mt-3 text-sm text-muted">{t(lang, "wallet.usdtExpected")}</p>
              <p className="mt-3 flex gap-2 rounded-xl bg-warning-bg p-3 text-sm leading-6"><Info size={16} className="mt-0.5 shrink-0 text-[var(--warning)]" />{t(lang, "wallet.usdtNote")}</p>
              <button type="button" disabled className="neo-button mt-5 w-full cursor-not-allowed opacity-60">{t(lang, "wallet.usdtUnavailable")}</button>
            </div>
          </section>
        )}

        {WALLET_GAME_TOPUPS_ENABLED && depositSub === "discord" && (
          <section className="grid items-start gap-5 lg:grid-cols-12">
            <div className={`${card} lg:col-span-8`}>
              <h2 className="flex items-center gap-2 text-base font-semibold"><MessageSquare size={19} className="text-[var(--primary)]" /> {t(lang, "coiz.discordTitle")}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{t(lang, "coiz.discordDesc")}</p>
              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <div>
                  <label htmlFor="discord-id" className="block text-sm font-semibold">{t(lang, "coiz.discordIdLabel")}</label>
                  <input id="discord-id" type="text" inputMode="numeric" value={discordId} onChange={(event) => setDiscordId(event.target.value)} placeholder={t(lang, "coiz.discordIdPh")} className="neo-field mt-2 font-mono" autoComplete="off" />
                  <details className="mt-2 text-xs leading-5 text-muted"><summary className="w-fit cursor-pointer font-semibold text-[var(--primary)]">{t(lang, "coiz.howToGetId")}</summary><p className="mt-1">{t(lang, "coiz.howToGetIdDesc")}</p></details>
                </div>
                <div>
                  <label htmlFor="discord-amount" className="block text-sm font-semibold">{t(lang, "coiz.amountLabel")}</label>
                  <input id="discord-amount" type="number" value={discordAmount} onChange={(event) => setDiscordAmount(event.target.value)} placeholder={t(lang, "coiz.amountPh")} className="neo-field mt-2" />
                  <div className="mt-2 grid grid-cols-4 gap-2">
                    {DISCORD_QUICK_AMOUNTS.map((item) => <button key={item.value} type="button" onClick={() => setDiscordAmount(item.value)} className={`${chip} ${discordAmount === item.value ? chipActive : ""}`}>{item.label}</button>)}
                  </div>
                </div>
              </div>
              <button type="button" onClick={() => void handleDiscordDeposit()} disabled={discordBusy} className="neo-button mt-6 w-full">{discordBusy ? <><Loader2 size={17} className="animate-spin" /> {t(lang, "wallet.creatingTx")}</> : <>{t(lang, "coiz.confirm")} <ArrowUpRight size={17} /></>}</button>
              {discordMessage && <p role="status" className="mt-3 rounded-xl border border-border-strong bg-background p-3 text-sm font-medium">{discordMessage}</p>}
            </div>
            <aside className={`${card} lg:col-span-4`}>
              <h3 className="flex items-center gap-2 text-base font-semibold"><CheckCircle2 size={18} className="text-[var(--primary)]" /> Discord Box</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{t(lang, "coiz.boxDesc")}</p>
              <Link href="/store/coiz" className="neo-button-secondary mt-5 w-full">{t(lang, "coiz.openFull")} <ExternalLink size={15} /></Link>
            </aside>
          </section>
        )}

        {WALLET_GAME_TOPUPS_ENABLED && depositSub === "minecraft" && (
          <section>
            {mcStep === "form" && (
              <div className="grid items-start gap-5 lg:grid-cols-12">
                <div className="flex flex-col gap-5 lg:col-span-8">
                  <div className={card}>
                    <h2 className="flex items-center gap-2 text-base font-semibold"><User size={19} className="text-[var(--primary)]" /> {t(lang, "coiz.mcPlayerTitle")}</h2>
                    <p className="mt-2 text-sm leading-6 text-muted">{t(lang, "coiz.mcPlayerDesc")}</p>
                    <input type="text" value={mcPlayerName} onChange={(event) => setMcPlayerName(event.target.value)} placeholder="Steve..." className="neo-field mt-4 font-mono" autoComplete="off" />
                  </div>
                  <div className={card}>
                    <h2 className="flex items-center gap-2 text-base font-semibold"><Banknote size={19} className="text-[var(--primary)]" /> {t(lang, "coiz.mcPackages")}</h2>
                    <div className="mt-5 grid grid-cols-2 gap-2 md:grid-cols-3">
                      {MC_PACKAGES.map((pkg) => (
                        <button key={pkg.id} type="button" aria-pressed={!mcUseCustom && mcSelectedPkg?.id === pkg.id} onClick={() => { setMcSelectedPkg(pkg); setMcUseCustom(false); }} className={`rounded-xl border border-border-strong bg-surface p-4 text-left transition hover:bg-button-hover ${!mcUseCustom && mcSelectedPkg?.id === pkg.id ? "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]" : ""}`}>
                          <span className="block text-sm font-bold">{pkg.label}</span>
                          <span className="mt-0.5 block text-xs font-semibold opacity-80">{pkg.xu.toLocaleString("vi-VN")} xu{ pkg.xu > pkg.vnd ? ` · +${Math.round((pkg.xu / pkg.vnd - 1) * 100)}%` : ""}</span>
                        </button>
                      ))}
                      <button type="button" aria-pressed={mcUseCustom} onClick={() => { setMcUseCustom(true); setMcSelectedPkg(null); }} className={`rounded-xl border border-border-strong bg-surface p-4 text-left transition hover:bg-button-hover ${mcUseCustom ? "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]" : ""}`}>
                        <span className="block text-sm font-bold">{t(lang, "coiz.custom")}</span>
                        <span className="mt-0.5 block text-xs font-semibold opacity-80">{t(lang, "coiz.customDesc")}</span>
                      </button>
                    </div>
                    {mcUseCustom && <input type="number" value={mcCustomAmount} onChange={(event) => setMcCustomAmount(event.target.value)} placeholder={t(lang, "coiz.customPh")} className="neo-field mt-4" />}
                    <button type="button" onClick={() => void handleMcSubmit()} disabled={mcBusy} className="neo-button mt-6 w-full">{mcBusy ? <><Loader2 size={17} className="animate-spin" /> {t(lang, "coiz.creatingOrder")}</> : <>{t(lang, "coiz.continue")} <ArrowUpRight size={17} /></>}</button>
                    {mcMessage && <p role="status" className="mt-3 rounded-xl border border-border-strong bg-background p-3 text-sm font-medium">{mcMessage}</p>}
                  </div>
                </div>
                <aside className={`${card} lg:col-span-4`}>
                  <h3 className="text-base font-semibold">Auto-Rank</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{t(lang, "coiz.autoRankDesc")}</p>
                  <dl className="mt-4 space-y-3">
                    {MC_AUTO_RANKS.map((r) => (
                      <div key={r.rank} className="flex items-center justify-between gap-3 text-sm"><dt className="font-bold" style={{ color: r.color }}>{r.rank}</dt><dd className="font-semibold text-muted">{fmtVnd(r.vnd)}</dd></div>
                    ))}
                  </dl>
                  <Link href="/store/coiz" className="neo-button-secondary mt-5 w-full">{t(lang, "coiz.openMcFull")} <ExternalLink size={15} /></Link>
                </aside>
              </div>
            )}

            {mcStep === "qr" && mcOrder && (
              <div className="mx-auto flex max-w-2xl flex-col gap-5">
                <div className="rounded-2xl bg-[var(--primary)] p-6 text-white shadow-[var(--elevation-card)]">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider opacity-80">{tf(lang, "coiz.payReceive", { xu: mcOrder.rewardXu.toLocaleString("vi-VN") })}</p>
                      <p className="mt-1 text-3xl font-bold tabular-nums">{fmtVnd(mcOrder.amount)}</p>
                      <p className="mt-1 text-sm opacity-90">{t(lang, "coiz.player")} <span className="font-mono font-bold">{mcOrder.playerName}</span></p>
                    </div>
                    {mcTimeLeft !== null && <span className="rounded-full border border-white/40 px-4 py-2 font-mono text-sm font-bold">{fmtTime(mcTimeLeft)}</span>}
                  </div>
                </div>
                <div className="grid gap-5 md:grid-cols-2">
                  <div className={cardSm}>
                    <img src={mcOrder.qrUrl} alt={t(lang, "coiz.qrAlt")} className="w-full rounded-xl border border-border-strong" />
                    <button type="button" onClick={() => void handleDownloadQR()} className="neo-button-secondary mt-4 w-full"><Download size={15} /> {t(lang, "pay.downloadQr")}</button>
                  </div>
                  <div className={cardSm}>
                    <h3 className="text-base font-semibold">{t(lang, "pay.bankInfo")}</h3>
                    {mcPayosUrl
                      ? <div className="mt-4 rounded-xl bg-[var(--primary-light)] p-4"><p className="text-sm font-semibold">{t(lang, "pay.payosAuto")}</p><button type="button" onClick={() => location.assign(mcPayosUrl)} className="neo-button mt-3 w-full">{t(lang, "pay.openPayos")} <ExternalLink size={15} /></button></div>
                      : <button type="button" onClick={() => void requestMcPayosLink()} disabled={mcPayosLoading} className="neo-button mt-4 w-full">{mcPayosLoading ? <>{t(lang, "pay.connectingPayos")} <Loader2 size={16} className="animate-spin" /></> : <>{t(lang, "pay.payViaPayos")} <ExternalLink size={15} /></>}</button>}
                    {mcPayosError && <p role="status" className="mt-3 rounded-xl border border-border-strong bg-background p-3 text-xs font-medium">{mcPayosError}</p>}
                    <dl className="mt-4 space-y-3 text-sm">
                      <div className="flex items-center justify-between gap-3"><dt className="text-xs font-semibold uppercase text-muted">{t(lang, "pay.bank")}</dt><dd className="font-bold">{mcOrder.bankId}</dd></div>
                      <div className="flex items-center justify-between gap-3"><dt className="text-xs font-semibold uppercase text-muted">{t(lang, "pay.accountNo")}</dt><dd className="flex items-center gap-1.5 font-mono font-bold">{mcOrder.accountNo}<button type="button" aria-label={t(lang, "pay.copyAccountNo")} onClick={() => handleMcCopy(mcOrder.accountNo, "acc")} className="grid size-7 place-items-center rounded-lg border border-border-strong hover:bg-button-hover">{mcCopied === "acc" ? <Check size={14} /> : <Copy size={14} />}</button></dd></div>
                      <div className="flex items-center justify-between gap-3"><dt className="text-xs font-semibold uppercase text-muted">{t(lang, "pay.content")}</dt><dd className="flex items-center gap-1.5 font-mono font-bold text-[var(--primary)]">{displayMcCode}<button type="button" aria-label={t(lang, "pay.copyContent")} onClick={() => handleMcCopy(displayMcCode, "code")} className="grid size-7 place-items-center rounded-lg border border-border-strong hover:bg-button-hover">{mcCopied === "code" ? <Check size={14} /> : <Copy size={14} />}</button></dd></div>
                    </dl>
                    {mcPayosQrCode && <p className="mt-3 text-xs leading-5 text-muted">{t(lang, "pay.payosCodeNote")}</p>}
                    <p className="mt-4 rounded-xl bg-[var(--error-bg)] p-3 text-xs font-semibold leading-5 text-[var(--error)]">{t(lang, "pay.exactContent")}</p>
                    {mcReviewRequested
                      ? <p role="status" className="mt-3 rounded-xl border border-border-strong bg-background p-3 text-sm font-medium">{t(lang, "pay.waitingAdmin")}</p>
                      : <button type="button" disabled={mcReviewBusy} onClick={() => void requestMinecraftReview()} className="neo-button-secondary mt-3 w-full">{mcReviewBusy ? t(lang, "pay.sendingRequest") : t(lang, "pay.otherBankReview")}</button>}
                    {mcReviewMessage && <p role="status" className="mt-2 text-xs font-semibold">{mcReviewMessage}</p>}
                    {mcPollStatus === "expired" && <p role="status" className="mt-3 rounded-xl border border-border-strong bg-background p-3 text-sm font-medium">{t(lang, "pay.qrExpired")}</p>}
                  </div>
                </div>
                {mcMessage && <p role="status" className="rounded-xl border border-border-strong bg-background p-3 text-sm font-medium">{mcMessage}</p>}
              </div>
            )}

            {mcStep === "done" && mcOrder && (
              <div className={`${card} mx-auto max-w-lg text-center`}>
                <span className="mx-auto grid size-16 place-items-center rounded-full bg-[var(--success-bg)] text-[var(--success)]"><CheckCircle2 size={32} /></span>
                <h2 className="mt-4 text-xl font-bold">{t(lang, "coiz.mcSuccess")}</h2>
                <p className="mt-1 text-sm text-muted">{tf(lang, "coiz.mcSuccessDesc", { name: mcOrder.playerName })}</p>
                <div className="mt-5 rounded-2xl bg-[#0a2540] p-6">
                  <p className="text-xs font-bold uppercase tracking-wider text-cyan-400">{t(lang, "coiz.claimCode")}</p>
                  <p className="mt-2 break-all font-mono text-2xl font-bold tracking-widest text-white">{mcClaimCode}</p>
                  <p className="mt-2 font-mono text-xs text-cyan-300">/napthe redeem {mcClaimCode}</p>
                </div>
                <button type="button" onClick={() => { setMcStep("form"); setMcOrder(null); setMcClaimCode(null); setMcSelectedPkg(null); setMcCustomAmount(""); }} className="neo-button mt-6 w-full">{t(lang, "coiz.topupAgain")}</button>
              </div>
            )}
          </section>
        )}

      </div>
    )}

    {walletTab === "withdraw" && (
      <section className="grid items-start gap-5 lg:grid-cols-[1.4fr_.6fr]">
        <form onSubmit={submitWithdraw} className={card}>
          <h2 className="flex items-center gap-2 text-base font-semibold"><Landmark size={19} className="text-[var(--primary)]" /> {t(lang, "wallet.withdrawTitle")}</h2>
          <p className="mt-2 text-sm leading-6 text-muted">{t(lang, "wallet.withdrawDesc")}</p>
          <p className="mt-5 text-sm font-semibold">{t(lang, "wallet.popularBanks")}</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {BANKS.slice(0, 8).map((bank) => <button key={bank} type="button" aria-pressed={withdrawBank === bank} onClick={() => { setWithdrawBank(bank); setBankQuery(bank); }} className={`${chip} ${withdrawBank === bank ? chipActive : ""}`}>{bank}</button>)}
          </div>
          <label htmlFor="withdraw-bank" className="mt-5 block text-sm font-semibold">{t(lang, "wallet.chooseBank")}</label>
          <div className="relative mt-2">
            <input id="withdraw-bank" type="text" value={bankQuery} placeholder={t(lang, "wallet.searchBank")} onChange={(event) => { setBankQuery(event.target.value); setBankOpen(true); setWithdrawBank(""); }} onFocus={() => setBankOpen(true)} onBlur={() => window.setTimeout(() => setBankOpen(false), 150)} className="neo-field" autoComplete="off" />
            {bankOpen && bankOptions.length > 0 && (
              <ul className="absolute inset-x-0 top-[calc(100%+4px)] z-10 max-h-56 overflow-auto rounded-xl border border-border-strong bg-surface p-1 shadow-[var(--elevation-popover)]">
                {bankOptions.map((bank) => <li key={bank}><button type="button" onMouseDown={() => { setWithdrawBank(bank); setBankQuery(bank); setBankOpen(false); }} className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-item-hover">{bank}</button></li>)}
              </ul>
            )}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="withdraw-account" className="block text-sm font-semibold">{t(lang, "wallet.accountNo")}</label>
              <input id="withdraw-account" type="text" inputMode="numeric" value={withdrawAccount} onChange={(event) => setWithdrawAccount(event.target.value.replace(/[^0-9]/g, ""))} placeholder={t(lang, "wallet.accountPh")} className="neo-field mt-2" />
            </div>
            <div>
              <label htmlFor="withdraw-holder" className="block text-sm font-semibold">{t(lang, "wallet.holder")}</label>
              <input id="withdraw-holder" type="text" value={withdrawHolder} onChange={(event) => setWithdrawHolder(event.target.value)} placeholder={t(lang, "wallet.holderPh")} className="neo-field mt-2" />
            </div>
          </div>
          <label htmlFor="withdraw-amount" className="mt-5 block text-sm font-semibold">{t(lang, "wallet.withdrawAmount")}</label>
          <input id="withdraw-amount" type="number" min={0} step={1000} value={withdrawAmount} onChange={(event) => setWithdrawAmount(Number(event.target.value))} className="neo-field mt-2" />
          <div className="mt-3 flex flex-wrap gap-2">
            {[25, 50, 75, 100].map((pct) => <button key={pct} type="button" onClick={() => setWithdrawAmount(Math.floor((balance * pct) / 100 / 1000) * 1000)} className="neo-button-secondary min-h-9 px-3 py-1.5 text-xs">{pct === 100 ? t(lang, "wallet.all") : `${pct}%`}</button>)}
            {[500000, 1000000, 2000000, 5000000].map((value) => <button key={value} type="button" onClick={() => setWithdrawAmount(value)} className="neo-button-secondary min-h-9 px-3 py-1.5 text-xs">{money(value)}</button>)}
          </div>
          {withdrawMessage && <p role="status" className="mt-4 rounded-xl border border-border-strong bg-background p-3 text-sm font-medium">{withdrawMessage}</p>}
        </form>

        <aside className={card}>
          <h2 className="text-base font-semibold">{t(lang, "wallet.withdrawSummary")}</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted">{t(lang, "wallet.availableBalance")}</dt><dd className="font-bold tabular-nums">{money(balance)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">{t(lang, "wallet.withdrawAmount")}</dt><dd className="font-bold tabular-nums">{money(withdrawAmount)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">{t(lang, "wallet.fee")}</dt><dd className="font-bold">—</dd></div>
            <div className="flex justify-between gap-3 border-t border-border pt-3"><dt className="font-bold">{t(lang, "wallet.netReceive")}</dt><dd className="font-bold tabular-nums">{money(withdrawAmount)}</dd></div>
          </dl>
          <button type="button" onClick={submitWithdraw} className="neo-button mt-5 w-full">{t(lang, "wallet.sendWithdraw")}</button>
          <p className="mt-3 text-xs leading-5 text-muted">{t(lang, "wallet.feeNote")}</p>
        </aside>

        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-2">
          <div className={cardSm}>
            <p className="flex items-center gap-2 font-semibold"><Info size={16} className="text-[var(--primary)]" /> {t(lang, "wallet.condition")}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{t(lang, "wallet.conditionDesc")}</p>
          </div>
          <div className={cardSm}>
            <p className="flex items-center gap-2 font-semibold"><Clock size={16} className="text-[var(--primary)]" /> {t(lang, "wallet.processingTime")}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{t(lang, "wallet.processingDesc")}</p>
          </div>
          <div className={cardSm}>
            <p className="flex items-center gap-2 font-semibold"><Banknote size={16} className="text-[var(--primary)]" /> {t(lang, "wallet.withdrawFee")}</p>
            <p className="mt-2 text-sm leading-6 text-muted">{t(lang, "wallet.withdrawFeeDesc")}</p>
          </div>
        </div>
      </section>
    )}

    {walletTab === "history" && (
      <section className={card}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Wallet activity</p>
            <h2 className="mt-1 text-xl font-bold">{t(lang, "wallet.historyHeading")}</h2>
          </div>
          <span className="neo-badge">{tf(lang, "wallet.historyCount", { shown: filteredLedger.length, total: ledger.length })}</span>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">{t(lang, "wallet.searchHistory")}</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={17} />
            <input type="search" value={historyQuery} onChange={(event) => setHistoryQuery(event.target.value)} placeholder={t(lang, "wallet.searchHistoryPh")} className="neo-field !pl-10" />
          </label>
          <button type="button" disabled={historyRefreshing} onClick={() => void refreshHistory()} className="neo-button-secondary min-h-9 px-3 py-2 text-xs disabled:opacity-50"><RefreshCw size={14} /> {historyRefreshing ? t(lang, "wallet.refreshing") : t(lang, "wallet.refresh")}</button>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t(lang, "wallet.filterHistory")}>
            {([["all", t(lang, "wallet.filterAll")], ["topup", t(lang, "wallet.entryTopup")], ["purchase", t(lang, "wallet.entryPurchase")], ["refund", t(lang, "wallet.entryRefund")], ["withdraw", t(lang, "wallet.entryWithdraw")], ["fee", t(lang, "wallet.entryFee")]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={historyFilter === value} onClick={() => setHistoryFilter(value)} className={`inline-flex h-9 items-center rounded-full px-3.5 text-xs font-bold transition ${historyFilter === value ? "bg-[var(--primary)] text-white" : "border border-border-strong bg-surface hover:bg-button-hover"}`}>{label}</button>
            ))}
          </div>
        </div>
        {historyMessage && <p role="status" className="mt-3 rounded-xl border border-border-strong bg-background p-3 text-sm font-medium">{historyMessage}</p>}
        {filteredLedger.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr>{[t(lang, "wallet.colTime"), t(lang, "wallet.colContent"), t(lang, "wallet.colType"), t(lang, "wallet.colAmount"), t(lang, "wallet.colBalance"), t(lang, "wallet.colStatus"), ""].map((h) => <th key={h} className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-muted">{h}</th>)}</tr>
              </thead>
              <tbody>
                {filteredLedger.map((entry) => (
                  <tr key={entry.id} className="border-t border-border hover:bg-item-hover">
                    <td className="whitespace-nowrap px-4 py-3 text-muted">{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.created_at))}</td>
                    <td className="max-w-64 px-4 py-3 font-medium">{entry.description || (entry.entry_type === "topup" ? t(lang, "wallet.topupDesc") : t(lang, "wallet.walletTx"))}</td>
                    <td className="whitespace-nowrap px-4 py-3"><span className="neo-badge">{entryLabel(lang, entry.entry_type)}</span></td>
                    <td className={`whitespace-nowrap px-4 py-3 text-right font-bold ${entry.entry_type === "purchase" ? "text-rose-700" : "text-[var(--success)]"}`}>{entry.entry_type === "purchase" ? "-" : "+"}{money(entry.amount)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-muted">—</td>
                    <td className="whitespace-nowrap px-4 py-3"><span className="font-semibold text-[var(--success)]">{t(lang, "wallet.completed")}</span></td>
                    <td className="px-4 py-3 text-right"><button type="button" disabled={historyBusy} onClick={() => void hideHistory("wallet", entry.id)} aria-label={t(lang, "wallet.deleteHistoryItem")} className="grid size-9 place-items-center rounded-lg border border-border-strong hover:bg-rose-100 disabled:opacity-50"><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs leading-5 text-muted">{t(lang, "wallet.balanceColNote")}</p>
          </div>
        ) : <p className="mt-4 rounded-2xl border-2 border-dashed border-border-strong p-5 text-center text-sm text-muted">{ledger.length === 0 ? t(lang, "wallet.noTx") : t(lang, "wallet.noTxMatch")}</p>}
      </section>
    )}

    {purchasedDownloads.length > 0 && <section className={card}><div className="flex items-center gap-3"><Download className="text-[var(--primary)]" /><div><h2 className="text-base font-semibold">{t(lang, "wallet.purchasedTitle")}</h2><p className="mt-1 text-sm text-muted">{t(lang, "wallet.purchasedDesc")}</p></div></div><ul className="mt-4 divide-y divide-border">{purchasedDownloads.map(item=><li key={item.transaction_id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="font-semibold">{item.title}</p><p className="mt-1 text-xs text-muted">{new Intl.DateTimeFormat("vi-VN",{dateStyle:"medium"}).format(new Date(item.created_at))}</p></div><button type="button" onClick={()=>void download(item.transaction_id)} className="neo-button-secondary"><Download size={15}/> {t(lang, "wallet.downloadProduct")}</button></li>)}</ul></section>}

    <section className={card}><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><PackageCheck className="text-[var(--primary)]" /><div><h2 className="text-base font-semibold">{t(lang, "wallet.accountTx")}</h2><p className="mt-1 text-sm text-muted">{t(lang, "wallet.accountTxDesc")}</p></div></div><div className="flex flex-wrap gap-2">{purchases.some(canHidePurchase)&&<button type="button" disabled={historyBusy} onClick={()=>void hideHistory("transaction")} className="neo-button-secondary min-h-9 px-3 py-2 text-xs"><Trash2 size={14}/> {t(lang, "wallet.hideOtherTx")}</button>}{(purchases.some(canHidePurchase)||ledger.length>0)&&<button type="button" disabled={historyBusy} onClick={()=>void hideHistory("all")} className="neo-button min-h-9 px-3 py-2 text-xs"><Trash2 size={14}/> {t(lang, "wallet.hideAllHistory")}</button>}</div></div>{historyMessage&&<p role="status" className="mt-3 rounded-xl border border-border-strong bg-background p-3 text-sm font-medium">{historyMessage}</p>}{purchases.length?<div className="mt-5 divide-y divide-border">{purchases.map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="break-words font-semibold">{purchaseTitle(p)}</p><p className="mt-1 text-sm text-muted">{p.metadata.prize_type==="wallet"?`${new Intl.NumberFormat("vi-VN").format(p.metadata.prize_amount||0)} ₫ vào ví`:money(p.amount)} · {p.metadata.manual_review_status==="rejected"?t(lang,"wallet.reviewRejected"):p.metadata.manual_review_requested&&p.status==="pending"?t(lang,"wallet.awaitingReview"):p.status==="success"?(p.metadata.type==="external_game_account"?(p.metadata.game_account_delivery?t(lang,"wallet.accDelivered"):t(lang,"wallet.accPreparing")):t(lang,"wallet.paymentConfirmed")):p.status==="failed"?t(lang,"wallet.txFailed"):t(lang,"wallet.awaitingPayment")}</p>{p.status==="success"&&p.metadata.game_account_delivery&&<div className="mt-3 w-fit max-w-full rounded-xl border border-[var(--border-strong)] bg-background p-3 text-sm"><p><b>{t(lang, "wallet.accountLabel")}</b> <span className="break-all font-mono">{p.metadata.game_account_delivery.username}</span></p><p className="mt-1"><b>{t(lang, "wallet.passwordLabel")}</b> <span className="break-all font-mono">{p.metadata.game_account_delivery.password}</span></p></div>}{p.status==="success"&&p.metadata.game_account_deliveries&&<section className="mt-4 w-full rounded-2xl border border-[var(--border-strong)] bg-background p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-[var(--primary)]">{t(lang, "wallet.deliveredAccounts")} <span className="ml-1 rounded-full bg-[var(--primary-light)] px-2 py-0.5 text-xs">{p.metadata.game_account_deliveries.length}</span></h3><p className="mt-1 text-xs text-muted">{t(lang, "wallet.deliveredDesc")}</p></div>{p.metadata.offer_type==="community"&&<button type="button" onClick={()=>downloadCommunityAccounts(p,p.metadata.game_account_deliveries||[])} className="neo-button-secondary min-h-9 px-3 py-2 text-xs"><Download size={15}/>{t(lang, "wallet.downloadTxt")}</button>}</div><details className="mt-3"><summary className="w-fit cursor-pointer rounded-lg px-1 py-1 text-sm font-bold text-[var(--primary)] underline underline-offset-2">{t(lang, "wallet.viewAccounts")}</summary><div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{p.metadata.game_account_deliveries.map((account,index)=><article key={`${p.id}-${index}`} className="min-w-0 rounded-xl border border-border-strong bg-surface p-3"><div className="mb-2 flex items-center justify-between gap-2"><p className="text-xs font-bold text-[var(--primary)]">{tf(lang, "wallet.accountN", { n: index + 1 })}</p><button type="button" onClick={()=>void copyCredential(`TK: ${account.username}\nMK: ${account.password}`,`${p.id}-${index}-all`)} className="inline-flex items-center gap-1 text-[11px] font-bold text-muted hover:text-[var(--primary)]"><Copy size={13}/>{copiedCredential===`${p.id}-${index}-all`?t(lang,"wallet.copied"):t(lang,"wallet.copyAccount")}</button></div><div className="space-y-2"><div className="flex min-w-0 items-center gap-2"><b className="w-8 shrink-0 text-xs">TK</b><code className="min-w-0 flex-1 break-all rounded-lg bg-[var(--secondary)] px-2 py-1.5 text-xs">{account.username}</code><button type="button" aria-label={tf(lang, "wallet.copyUsernameAria", { n: index + 1 })} onClick={()=>void copyCredential(account.username,`${p.id}-${index}-username`)} className="grid size-8 shrink-0 place-items-center rounded-lg border border-border-strong hover:bg-background">{copiedCredential===`${p.id}-${index}-username`?"✓":<Copy size={14}/>}</button></div><div className="flex min-w-0 items-center gap-2"><b className="w-8 shrink-0 text-xs">MK</b><code className="min-w-0 flex-1 break-all rounded-lg bg-[var(--secondary)] px-2 py-1.5 text-xs">{account.password}</code><button type="button" aria-label={tf(lang, "wallet.copyPasswordAria", { n: index + 1 })} onClick={()=>void copyCredential(account.password,`${p.id}-${index}-password`)} className="grid size-8 shrink-0 place-items-center rounded-lg border border-border-strong hover:bg-background">{copiedCredential===`${p.id}-${index}-password`?"✓":<Copy size={14}/>}</button></div></div></article>)}</div></details></section>}</div><div className="flex items-center gap-2">{p.status==="success"&&p.metadata?.type==="product"&&<button type="button" onClick={()=>download(p.id)} className="neo-button-secondary">{t(lang, "wallet.downloadProduct")} <ExternalLink size={15}/></button>}{canHidePurchase(p)&&<button type="button" disabled={historyBusy} onClick={()=>void hideHistory("transaction",p.id)} aria-label={t(lang, "wallet.deleteTx")} className="grid size-10 place-items-center rounded-lg border border-border-strong hover:bg-rose-100 disabled:opacity-50"><Trash2 size={15}/></button>}</div></div>)}</div>:<p className="mt-5 rounded-2xl border-2 border-dashed border-border-strong p-4 text-center text-sm text-muted">{t(lang, "wallet.noAccountTx")}</p>}</section>
    <section className={`${cardSm} flex flex-wrap items-center justify-between gap-4`}><div><h2 className="font-semibold">{t(lang, "wallet.exploreStore")}</h2><p className="mt-1 text-sm text-muted">{t(lang, "wallet.exploreDesc")}</p></div><Link href="/store" className="neo-button-secondary">{t(lang, "wallet.openStore")} <ArrowUpRight size={16}/></Link></section>
  </div>
  </main>
  );
}
