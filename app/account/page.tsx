"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/app/utils/supabaseClient";
import { ArrowDownToLine, ArrowUpRight, Banknote, Clock, Copy, CreditCard, Download, ExternalLink, Info, Landmark, LifeBuoy, LogOut, PackageCheck, Plus, RefreshCw, RotateCcw, Search, ShieldCheck, Trash2 } from "lucide-react";

type Purchase = { id: string; amount: number; status: string; metadata: { type?: string; category?: string; duration_days?: number; product_title?: string; offer_title?: string; prize_type?: string; prize_amount?: number; prize_label?: string; quantity?:number; offer_type?:string; manual_review_requested?: boolean; manual_review_status?: string; game_account_delivery?: { username: string; password: string }; game_account_deliveries?:{username:string;password:string}[] }; created_at: string };
type LedgerEntry = { id: string; amount: number; entry_type: string; description: string | null; created_at: string };
type PurchasedDownload = { transaction_id: string; title: string; created_at: string };
const protectedPurchaseTypes = new Set(["product", "key", "game_account", "game_account_offer_purchase", "external_game_account"]);
const canHidePurchase = (purchase: Purchase) => !protectedPurchaseTypes.has(purchase.metadata?.type || "");
const money = (amount: number) => `${new Intl.NumberFormat("vi-VN").format(amount)}₫`;
const entryLabels: Record<string, string> = { topup: "Nạp tiền", purchase: "Mua hàng", refund: "Hoàn tiền", withdraw: "Rút tiền", fee: "Trừ phí dịch vụ", adjustment: "Điều chỉnh" };

export default function AccountPage() {
  const [email, setEmail] = useState("");
  const [ready, setReady] = useState(false);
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

  function submitWithdraw(event: FormEvent) {
    event.preventDefault();
    if (!withdrawBank || !withdrawAccount.trim() || !withdrawHolder.trim() || withdrawAmount <= 0) {
      setWithdrawMessage("Vui lòng chọn ngân hàng, nhập số tài khoản, tên chủ tài khoản và số tiền rút.");
      return;
    }
    setWithdrawMessage("Tính năng rút tiền đang được chuẩn bị — vui lòng liên hệ hỗ trợ để được hướng dẫn rút tiền thủ công.");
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
      if (!response.ok || !result.success) throw new Error(result.error || "Không tải được lịch sử ví.");
      setBalance(Number(result.balance) || 0);
      setLedger(result.ledger || []);
    } catch (error) {
      setHistoryMessage(error instanceof Error ? error.message : "Không tải được lịch sử ví.");
    } finally {
      setHistoryRefreshing(false);
    }
  }

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) { location.assign("/login?next=/account"); return; }
      if (active) setEmail(data.user.email || "");
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) { location.assign("/login?next=/account"); return; }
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
        setReady(true);
      }
    })();
    return () => { active = false; };
  }, []);

  async function signOut() { await supabase.auth.signOut(); location.assign("/"); }

  async function hideHistory(type: "transaction" | "wallet" | "all", id?: string) {
    const prompt = id ? "Ẩn mục lịch sử này khỏi tài khoản?" : type === "all" ? "Ẩn lịch sử giao dịch không phải mua hàng và toàn bộ lịch sử ví? Các giao dịch mua tool/key/acc sẽ được giữ." : type === "transaction" ? "Ẩn các giao dịch không phải mua tool/key/acc?" : "Ẩn toàn bộ lịch sử ví?";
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
      if (!response.ok || !result.success) throw new Error(result.error || "Không xóa được lịch sử.");
      if (type === "transaction" || type === "all") setPurchases(items => id ? items.filter(item => item.id !== id) : items.filter(item => !canHidePurchase(item)));
      if (type === "wallet" || type === "all") setLedger(items => id ? items.filter(item => item.id !== id) : []);
      setHistoryMessage("Đã ẩn lịch sử. Quyền tải sản phẩm đã mua vẫn được giữ.");
    } catch (error) {
      setHistoryMessage(error instanceof Error ? error.message : "Không xóa được lịch sử.");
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
      if (!response.ok || !result.success) { setWalletMessage(result.error || "Không tạo được giao dịch nạp ví."); return; }
      location.assign(`/payment?amount=${result.amount}&content=${encodeURIComponent(result.content)}&method=Banking&expiry=${result.expiry}&txId=${encodeURIComponent(result.id)}`);
    } catch { setWalletMessage("Máy chủ chưa phản hồi. Vui lòng thử lại."); }
    finally { setWalletBusy(false); }
  }

  async function download(id: string) {
    const { data } = await supabase.auth.getSession();
    const response = await fetch(`/api/product-download?transactionId=${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, cache: "no-store" });
    const result = await response.json();
    if (result.success && result.url) window.location.assign(result.url); else alert(result.error || "Không thể tải sản phẩm.");
  }

  async function copyCredential(value: string, key: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedCredential(key);
      window.setTimeout(() => setCopiedCredential((current) => current === key ? "" : current), 1800);
    } catch {
      alert("Không sao chép được. Vui lòng chọn và sao chép thủ công.");
    }
  }

  function downloadCommunityAccounts(purchase: Purchase, accounts: { username: string; password: string }[]) {
    const content = accounts.map((account, index) => `Tài khoản ${index + 1}\nTK: ${account.username}\nMK: ${account.password}`).join("\n\n");
    const blob = new Blob(["\uFEFF", `${purchaseTitle(purchase)}\n\n${content}\n`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `tai-khoan-${purchase.id.slice(0, 8)}.txt`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const manualReviewOrders = purchases.filter((purchase) => purchase.metadata?.manual_review_requested && purchase.status === "pending");
  const purchaseTitle = (purchase: Purchase) => `${purchase.metadata?.offer_title || purchase.metadata?.product_title || purchase.metadata?.prize_label || "Giao dịch"}${(purchase.metadata?.quantity||1)>1?` · ${purchase.metadata.quantity} tài khoản`:""}`
    || (purchase.metadata?.type === "key" ? `Key ${purchase.metadata.category || "license"} · ${purchase.metadata.duration_days || ""} ngày` : purchase.metadata?.type === "wallet_topup" ? "Nạp tiền vào ví" : "Sản phẩm số");

  return <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 text-[var(--foreground)] md:px-10"><div className="mx-auto max-w-6xl">
    <header className="flex flex-wrap items-end justify-between gap-5 border-b-[3px] border-[var(--border-strong)] pb-7"><div><p className="text-xs font-black tracking-[.18em]">GUMBALLZ HUB / TÀI KHOẢN</p><h1 className="mt-3 text-4xl font-black uppercase tracking-[-.04em] sm:text-5xl">Tài khoản của bạn</h1><p className="mt-3 break-all text-sm font-semibold text-[var(--muted)]">{ready ? `Xin chào, ${email}` : "Đang tải tài khoản…"}</p></div><div className="flex flex-wrap gap-3">{isAdmin && <Link href="/admin" className="neo-button bg-[var(--primary-light)]"><ShieldCheck size={17}/> Mở trang Admin <ArrowUpRight size={16}/></Link>}<button type="button" onClick={signOut} className="neo-button-secondary"><LogOut size={16}/> Đăng xuất</button></div></header>

    {manualReviewOrders.length > 0 && <section role="status" aria-live="polite" className="neo-card mt-7 bg-[var(--background)] p-5 sm:p-6"><h2 className="text-lg font-black">Đơn đang chờ Admin duyệt</h2><p className="mt-1 text-sm font-semibold">Bạn đã báo thanh toán bằng ngân hàng chưa hỗ trợ tự động. Admin sẽ kiểm tra giao dịch và cập nhật trạng thái tại đây.</p><ul className="mt-3 divide-y-2 divide-black/20">{manualReviewOrders.map((purchase) => <li key={purchase.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="font-bold">{purchaseTitle(purchase)}</span><span className="font-black">{money(purchase.amount)} · Đang chờ duyệt</span></li>)}</ul></section>}
    {/* Tổng quan ví: 2 cột Khả dụng / Chờ xử lý + 3 nút hành động */}
    <section className="mt-7 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--elevation-card)] sm:p-8">
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-xs font-black uppercase tracking-[.16em] text-[var(--muted)]">Khả dụng</p>
          <p className="mt-2 break-words text-3xl font-black tabular-nums sm:text-4xl">{money(balance)}</p>
        </div>
        <div>
          <p className="text-xs font-black uppercase tracking-[.16em] text-[var(--muted)]">Chờ xử lý</p>
          <p className="mt-2 break-words text-3xl font-black tabular-nums sm:text-4xl">{money(pendingTotal)}</p>
          <p className="mt-2 text-sm font-bold text-[var(--muted)]">Tổng các đơn đang chờ thanh toán hoặc chờ duyệt.</p>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/contact" className="neo-button-secondary"><LifeBuoy size={16} /> Hỗ trợ nạp tiền</Link>
        <button type="button" onClick={() => setWalletTab("withdraw")} className="neo-button-secondary"><ArrowDownToLine size={16} /> Rút tiền</button>
        <button type="button" onClick={() => setWalletTab("deposit")} className="neo-button"><Plus size={16} /> Nạp tiền</button>
      </div>
    </section>

    {/* Dải thống kê 3 cột */}
    <section className="mt-5 grid gap-3 sm:grid-cols-3">
      <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[var(--elevation-card)]">
        <p className="text-xs font-black uppercase tracking-[.16em] text-[var(--muted)]">Tổng đã nạp</p>
        <p className="mt-2 break-words text-xl font-black tabular-nums">{money(totalTopup)}</p>
      </div>
      <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[var(--elevation-card)]">
        <p className="text-xs font-black uppercase tracking-[.16em] text-[var(--muted)]">Đã chi tiêu</p>
        <p className="mt-2 break-words text-xl font-black tabular-nums">{money(totalSpent)}</p>
      </div>
      <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[var(--elevation-card)]">
        <p className="text-xs font-black uppercase tracking-[.16em] text-[var(--muted)]">Lịch sử giao dịch</p>
        <p className="mt-2 text-xl font-black tabular-nums">{ledger.length} giao dịch</p>
        <button type="button" onClick={() => setWalletTab("history")} className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-[var(--primary)] hover:underline">Xem toàn bộ <ArrowUpRight size={15} /></button>
      </div>
    </section>

    {/* Tab viên thuốc */}
    <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Ví tiền">
      {([["deposit", "Nạp tiền (VietQR / USDT)"], ["withdraw", "Rút tiền (Ngân hàng)"], ["history", "Lịch sử"]] as const).map(([value, label]) => (
        <button key={value} type="button" role="tab" aria-selected={walletTab === value} onClick={() => setWalletTab(value)} className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-bold transition ${walletTab === value ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--button-hover)]"}`}>{label}</button>
      ))}
    </div>

    {walletTab === "deposit" && (
      <section className="mt-4 grid items-start gap-5 lg:grid-cols-2">
        <form onSubmit={topUp} className="neo-card bg-[var(--surface)] p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-black"><CreditCard size={20} /> Ngân hàng Việt Nam (VietQR)</h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-[var(--muted)]">Mã QR tạo tự động, hệ thống kiểm tra tự động 24/7. Chọn số tiền rồi thanh toán bằng chuyển khoản — số dư được cộng tự động sau khi nhận xác nhận.</p>
          <div className="mt-5 flex flex-wrap gap-2">{[50000, 100000, 200000, 500000, 1000000, 2000000].map((value) => <button key={value} type="button" aria-pressed={amount === value} onClick={() => setAmount(value)} className={`flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-strong)] px-3 text-sm font-black shadow-[var(--elevation-card)] ${amount === value ? "bg-[var(--primary)] text-white" : "bg-[var(--surface)] hover:bg-[var(--background)]"}`}>{money(value)}</button>)}</div>
          <label htmlFor="wallet-amount" className="mt-5 block text-sm font-extrabold">Hoặc nhập số tiền khác (VNĐ) — tối thiểu 10.000₫, bội số 1.000₫</label>
          <input id="wallet-amount" type="number" min={10000} max={20000000} step={1000} value={amount} onChange={(event) => setAmount(Number(event.target.value))} className="neo-field mt-2" />
          <div className="mt-3 flex flex-wrap gap-2">
            {[50000, 100000, 500000].map((step) => <button key={step} type="button" onClick={() => setAmount((v) => v + step)} className="neo-button-secondary min-h-9 px-3 py-1.5 text-xs">+{money(step)}</button>)}
            <button type="button" onClick={() => setAmount(50000)} className="neo-button-secondary min-h-9 px-3 py-1.5 text-xs"><RotateCcw size={13} /> Đặt lại</button>
          </div>
          <button type="submit" disabled={walletBusy} className="neo-button mt-5 w-full">{walletBusy ? "Đang tạo giao dịch…" : `Tạo mã QR Nạp ${money(amount)}`}<ArrowUpRight size={17} /></button>
          {walletMessage && <p role="status" className="mt-3 border border-[var(--border-strong)] bg-[var(--background)] p-3 text-sm font-bold">{walletMessage}</p>}
        </form>

        <div className="neo-card bg-[var(--surface)] p-6 opacity-90 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-black"><Banknote size={20} /> Nạp Quốc tế USDT (BEP-20)</h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-[var(--muted)]">Nạp USDT qua mạng BEP-20. Phương thức này đang được chuẩn bị.</p>
          <button type="button" disabled className="neo-button-secondary mt-5 w-full cursor-not-allowed opacity-60"><RefreshCw size={16} /> Tỷ giá USDT — sắp mở</button>
          <div className="mt-5 flex flex-wrap gap-2">{[5, 10, 20, 50, 100, 200].map((value) => <button key={value} type="button" aria-pressed={usdtAmount === value} onClick={() => setUsdtAmount(value)} className={`flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-strong)] px-3 text-sm font-black shadow-[var(--elevation-card)] ${usdtAmount === value ? "bg-[var(--primary)] text-white" : "bg-[var(--surface)] hover:bg-[var(--background)]"}`}>{value} USDT</button>)}</div>
          <label htmlFor="usdt-amount" className="mt-5 block text-sm font-extrabold">Số USDT khác (tối thiểu 5 USDT)</label>
          <input id="usdt-amount" type="number" min={5} step={1} value={usdtAmount} onChange={(event) => setUsdtAmount(Number(event.target.value))} className="neo-field mt-2" disabled />
          <p className="mt-3 text-sm font-semibold text-[var(--muted)]">Thực nhận dự kiến: — (tỷ giá sẽ hiển thị khi phương thức mở).</p>
          <p className="mt-3 flex gap-2 rounded-xl bg-[var(--warning-bg)] p-3 text-sm font-semibold leading-6"><Info size={16} className="mt-0.5 shrink-0 text-[var(--warning)]" />Khi phương thức mở, mỗi giao dịch sẽ gắn 4 số lẻ để nhận diện. Hiện tại USDT chưa được hỗ trợ — vui lòng dùng VietQR.</p>
          <button type="button" disabled className="neo-button mt-5 w-full cursor-not-allowed opacity-60">USDT chưa khả dụng</button>
        </div>
      </section>
    )}

    {walletTab === "withdraw" && (
      <section className="mt-4 grid items-start gap-5 lg:grid-cols-[1.4fr_.6fr]">
        <form onSubmit={submitWithdraw} className="neo-card bg-[var(--surface)] p-6 sm:p-8">
          <h2 className="flex items-center gap-2 text-xl font-black"><Landmark size={20} /> Rút tiền về ngân hàng</h2>
          <p className="mt-2 text-sm font-semibold leading-6 text-[var(--muted)]">Chọn ngân hàng nhận tiền và nhập thông tin. Tính năng rút tiền đang được chuẩn bị.</p>
          <p className="mt-5 text-sm font-extrabold">Ngân hàng phổ biến</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {BANKS.slice(0, 8).map((bank) => <button key={bank} type="button" aria-pressed={withdrawBank === bank} onClick={() => { setWithdrawBank(bank); setBankQuery(bank); }} className={`flex min-h-11 items-center justify-center rounded-xl border border-[var(--border-strong)] px-2 text-xs font-black shadow-[var(--elevation-card)] ${withdrawBank === bank ? "bg-[var(--primary)] text-white" : "bg-[var(--surface)] hover:bg-[var(--background)]"}`}>{bank}</button>)}
          </div>
          <label htmlFor="withdraw-bank" className="mt-5 block text-sm font-extrabold">Chọn ngân hàng (gõ để tìm)</label>
          <div className="relative mt-2">
            <input id="withdraw-bank" type="text" value={bankQuery} placeholder="Tìm ngân hàng…" onChange={(event) => { setBankQuery(event.target.value); setBankOpen(true); setWithdrawBank(""); }} onFocus={() => setBankOpen(true)} onBlur={() => window.setTimeout(() => setBankOpen(false), 150)} className="neo-field" autoComplete="off" />
            {bankOpen && bankOptions.length > 0 && (
              <ul className="absolute inset-x-0 top-[calc(100%+4px)] z-10 max-h-56 overflow-auto rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-1 shadow-[var(--elevation-popover)]">
                {bankOptions.map((bank) => <li key={bank}><button type="button" onMouseDown={() => { setWithdrawBank(bank); setBankQuery(bank); setBankOpen(false); }} className="w-full rounded-lg px-3 py-2 text-left text-sm font-bold hover:bg-[var(--item-hover)]">{bank}</button></li>)}
              </ul>
            )}
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="withdraw-account" className="block text-sm font-extrabold">Số tài khoản</label>
              <input id="withdraw-account" type="text" inputMode="numeric" value={withdrawAccount} onChange={(event) => setWithdrawAccount(event.target.value.replace(/[^0-9]/g, ""))} placeholder="VD: 0123456789" className="neo-field mt-2" />
            </div>
            <div>
              <label htmlFor="withdraw-holder" className="block text-sm font-extrabold">Tên chủ tài khoản</label>
              <input id="withdraw-holder" type="text" value={withdrawHolder} onChange={(event) => setWithdrawHolder(event.target.value)} placeholder="VD: NGUYEN VAN A" className="neo-field mt-2" />
            </div>
          </div>
          <label htmlFor="withdraw-amount" className="mt-5 block text-sm font-extrabold">Số tiền rút</label>
          <input id="withdraw-amount" type="number" min={0} step={1000} value={withdrawAmount} onChange={(event) => setWithdrawAmount(Number(event.target.value))} className="neo-field mt-2" />
          <div className="mt-3 flex flex-wrap gap-2">
            {[25, 50, 75, 100].map((pct) => <button key={pct} type="button" onClick={() => setWithdrawAmount(Math.floor((balance * pct) / 100 / 1000) * 1000)} className="neo-button-secondary min-h-9 px-3 py-1.5 text-xs">{pct === 100 ? "Tất cả" : `${pct}%`}</button>)}
            {[500000, 1000000, 2000000, 5000000].map((value) => <button key={value} type="button" onClick={() => setWithdrawAmount(value)} className="neo-button-secondary min-h-9 px-3 py-1.5 text-xs">{money(value)}</button>)}
          </div>
          {withdrawMessage && <p role="status" className="mt-4 border border-[var(--border-strong)] bg-[var(--background)] p-3 text-sm font-bold">{withdrawMessage}</p>}
        </form>

        <aside className="neo-card bg-[var(--surface)] p-6 sm:p-8">
          <h2 className="text-xl font-black">Tóm tắt rút tiền</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between gap-3"><dt className="font-semibold text-[var(--muted)]">Số dư khả dụng</dt><dd className="font-black tabular-nums">{money(balance)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="font-semibold text-[var(--muted)]">Số tiền rút</dt><dd className="font-black tabular-nums">{money(withdrawAmount)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="font-semibold text-[var(--muted)]">Phí</dt><dd className="font-black">—</dd></div>
            <div className="flex justify-between gap-3 border-t border-[var(--border-strong)] pt-3"><dt className="font-black">Thực nhận</dt><dd className="font-black tabular-nums">{money(withdrawAmount)}</dd></div>
          </dl>
          <button type="button" onClick={submitWithdraw} className="neo-button mt-5 w-full">Gửi yêu cầu rút tiền</button>
          <p className="mt-3 text-xs leading-5 text-[var(--muted)]">Phí rút sẽ được thông báo khi tính năng mở.</p>
        </aside>

        <div className="grid gap-3 sm:grid-cols-3 lg:col-span-2">
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[var(--elevation-card)]">
            <p className="flex items-center gap-2 font-black"><Info size={16} className="text-[var(--primary)]" /> Điều kiện</p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Tên chủ tài khoản phải trùng với tên tài khoản GumballZ Hub của bạn.</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[var(--elevation-card)]">
            <p className="flex items-center gap-2 font-black"><Clock size={16} className="text-[var(--primary)]" /> Thời gian xử lý</p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Yêu cầu rút được xử lý thủ công trong giờ làm việc sau khi tính năng mở.</p>
          </div>
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[var(--elevation-card)]">
            <p className="flex items-center gap-2 font-black"><Banknote size={16} className="text-[var(--primary)]" /> Phí rút tiền</p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Chưa áp dụng phí. Mức phí (nếu có) sẽ hiển thị trước khi bạn xác nhận.</p>
          </div>
        </div>
      </section>
    )}

    {walletTab === "history" && (
      <section className="neo-card mt-4 bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-black tracking-widest">WALLET ACTIVITY</p>
            <h2 className="mt-1 text-2xl font-black">Lịch sử ví</h2>
          </div>
          <span className="neo-badge">{filteredLedger.length} / {ledger.length} giao dịch</span>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Tìm trong lịch sử ví</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" size={17} />
            <input type="search" value={historyQuery} onChange={(event) => setHistoryQuery(event.target.value)} placeholder="Tìm theo mô tả giao dịch…" className="neo-field !pl-10" />
          </label>
          <button type="button" disabled={historyRefreshing} onClick={() => void refreshHistory()} className="neo-button-secondary min-h-9 px-3 py-2 text-xs disabled:opacity-50"><RefreshCw size={14} /> {historyRefreshing ? "Đang làm mới…" : "Làm mới"}</button>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc lịch sử ví">
            {([["all", "Tất cả"], ["topup", "Nạp tiền"], ["purchase", "Mua hàng"], ["refund", "Hoàn tiền"], ["withdraw", "Rút tiền"], ["fee", "Trừ phí dịch vụ"]] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={historyFilter === value} onClick={() => setHistoryFilter(value)} className={`inline-flex h-9 items-center rounded-full px-3.5 text-xs font-bold transition ${historyFilter === value ? "bg-[var(--primary)] text-white" : "border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--button-hover)]"}`}>{label}</button>
            ))}
          </div>
        </div>
        {historyMessage && <p role="status" className="mt-3 border border-[var(--border-strong)] bg-[var(--background)] p-3 text-sm font-bold">{historyMessage}</p>}
        {filteredLedger.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[var(--background)]">
                <tr>{["Thời gian", "Nội dung", "Loại giao dịch", "Số tiền", "Số dư", "Trạng thái", ""].map((h) => <th key={h} className="px-3 py-3 font-black">{h}</th>)}</tr>
              </thead>
              <tbody>
                {filteredLedger.map((entry) => (
                  <tr key={entry.id} className="border-t border-[var(--border-strong)] hover:bg-[var(--item-hover)]">
                    <td className="whitespace-nowrap px-3 py-3 text-[var(--muted)]">{new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(entry.created_at))}</td>
                    <td className="max-w-64 px-3 py-3 font-bold">{entry.description || (entry.entry_type === "topup" ? "Nạp tiền vào ví" : "Giao dịch ví")}</td>
                    <td className="whitespace-nowrap px-3 py-3"><span className="neo-badge">{entryLabels[entry.entry_type] || entry.entry_type}</span></td>
                    <td className={`whitespace-nowrap px-3 py-3 text-right font-black ${entry.entry_type === "purchase" ? "text-rose-700" : "text-[var(--success)]"}`}>{entry.entry_type === "purchase" ? "-" : "+"}{money(entry.amount)}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-[var(--muted)]">—</td>
                    <td className="whitespace-nowrap px-3 py-3"><span className="font-bold text-[var(--success)]">Hoàn thành</span></td>
                    <td className="px-3 py-3 text-right"><button type="button" disabled={historyBusy} onClick={() => void hideHistory("wallet", entry.id)} aria-label="Xóa mục lịch sử ví" className="grid size-9 place-items-center rounded-lg border border-[var(--border-strong)] hover:bg-rose-100 disabled:opacity-50"><Trash2 size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs leading-5 text-[var(--muted)]">Cột Số dư đang để trống vì API ví chưa trả số dư sau từng giao dịch; cột Trạng thái hiển thị “Hoàn thành” vì sổ ví chỉ ghi các giao dịch đã chốt.</p>
          </div>
        ) : <p className="mt-4 border-2 border-dashed border-[var(--border-strong)] p-5 text-sm font-semibold text-[var(--muted)]">{ledger.length === 0 ? "Chưa có giao dịch trong ví." : "Không tìm thấy giao dịch nào khớp."}</p>}
      </section>
    )}

    {purchasedDownloads.length > 0 && <section className="neo-card mt-6 bg-[var(--background)] p-6 sm:p-8"><div className="flex items-center gap-3"><Download/><div><h2 className="text-xl font-black">Sản phẩm đã mua</h2><p className="mt-1 text-sm font-semibold text-[var(--muted)]">Link tải vẫn ở đây nếu bạn ẩn lịch sử giao dịch.</p></div></div><ul className="mt-4 divide-y-2 divide-black/20">{purchasedDownloads.map(item=><li key={item.transaction_id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><b>{item.title}</b><p className="mt-1 text-xs text-[var(--muted)]">{new Intl.DateTimeFormat("vi-VN",{dateStyle:"medium"}).format(new Date(item.created_at))}</p></div><button type="button" onClick={()=>void download(item.transaction_id)} className="neo-button-secondary"><Download size={15}/> Tải sản phẩm</button></li>)}</ul></section>}

    

    <section className="neo-card mt-6 bg-[var(--surface)] p-6 sm:p-8"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-3"><PackageCheck/><div><h2 className="text-xl font-black">Giao dịch tài khoản</h2><p className="mt-1 text-sm font-semibold text-[var(--muted)]">Đơn mua hàng, vòng quay và nạp ví của tài khoản này.</p></div></div><div className="flex flex-wrap gap-2">{purchases.some(canHidePurchase)&&<button type="button" disabled={historyBusy} onClick={()=>void hideHistory("transaction")} className="neo-button-secondary min-h-9 px-3 py-2 text-xs"><Trash2 size={14}/> Xóa giao dịch khác</button>}{(purchases.some(canHidePurchase)||ledger.length>0)&&<button type="button" disabled={historyBusy} onClick={()=>void hideHistory("all")} className="neo-button min-h-9 px-3 py-2 text-xs"><Trash2 size={14}/> Xóa toàn bộ lịch sử</button>}</div></div>{historyMessage&&<p role="status" className="mt-3 border border-[var(--border-strong)] bg-[var(--background)] p-3 text-sm font-bold">{historyMessage}</p>}{purchases.length?<div className="mt-5 divide-y-2 divide-black">{purchases.map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><b className="break-words">{purchaseTitle(p)}</b><p className="mt-1 text-sm text-[var(--muted)]">{p.metadata.prize_type==="wallet"?`${new Intl.NumberFormat("vi-VN").format(p.metadata.prize_amount||0)} ₫ vào ví`:money(p.amount)} · {p.metadata.manual_review_status==="rejected"?"Yêu cầu bị từ chối":p.metadata.manual_review_requested&&p.status==="pending"?"Đang chờ Admin duyệt":p.status==="success"?(p.metadata.type==="external_game_account"?(p.metadata.game_account_delivery?"Đã giao acc":"Đã thanh toán · Shop đang chuẩn bị acc"):"Đã xác nhận thanh toán"):p.status==="failed"?"Giao dịch thất bại":"Đang chờ thanh toán"}</p>{p.status==="success"&&p.metadata.game_account_delivery&&<div className="mt-3 w-fit max-w-full rounded-xl border border-[#3BA7F2]/30 bg-[var(--background)] p-3 text-sm"><p><b>Tài khoản:</b> <span className="break-all font-mono">{p.metadata.game_account_delivery.username}</span></p><p className="mt-1"><b>Mật khẩu:</b> <span className="break-all font-mono">{p.metadata.game_account_delivery.password}</span></p></div>}{p.status==="success"&&p.metadata.game_account_deliveries&&<section className="mt-4 w-full rounded-2xl border border-[#3BA7F2]/25 bg-[#F5FBFF] p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-black text-[var(--primary)]">Tài khoản đã giao <span className="ml-1 rounded-full bg-[var(--primary-light)]/60 px-2 py-0.5 text-xs">{p.metadata.game_account_deliveries.length}</span></h3><p className="mt-1 text-xs text-[var(--muted)]">Sao chép thông tin hoặc tải danh sách về máy.</p></div>{p.metadata.offer_type==="community"&&<button type="button" onClick={()=>downloadCommunityAccounts(p,p.metadata.game_account_deliveries||[])} className="neo-button-secondary min-h-9 px-3 py-2 text-xs"><Download size={15}/>Tải file TXT</button>}</div><details className="mt-3"><summary className="w-fit cursor-pointer rounded-lg px-1 py-1 text-sm font-black text-[var(--primary)] underline underline-offset-2">Xem danh sách TK / MK</summary><div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{p.metadata.game_account_deliveries.map((account,index)=><article key={`${p.id}-${index}`} className="min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3"><div className="mb-2 flex items-center justify-between gap-2"><p className="text-xs font-black text-[var(--primary)]">Tài khoản {index+1}</p><button type="button" onClick={()=>void copyCredential(`TK: ${account.username}\nMK: ${account.password}`,`${p.id}-${index}-all`)} className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--muted)] hover:text-[var(--primary)]"><Copy size={13}/>{copiedCredential===`${p.id}-${index}-all`?"Đã sao chép":"Sao chép acc"}</button></div><div className="space-y-2"><div className="flex min-w-0 items-center gap-2"><b className="w-8 shrink-0 text-xs">TK</b><code className="min-w-0 flex-1 break-all rounded-lg bg-[var(--secondary)] px-2 py-1.5 text-xs">{account.username}</code><button type="button" aria-label={`Sao chép tên đăng nhập tài khoản ${index+1}`} onClick={()=>void copyCredential(account.username,`${p.id}-${index}-username`)} className="grid size-8 shrink-0 place-items-center rounded-lg border border-[var(--border-strong)] hover:bg-[var(--background)]">{copiedCredential===`${p.id}-${index}-username`?"✓":<Copy size={14}/>}</button></div><div className="flex min-w-0 items-center gap-2"><b className="w-8 shrink-0 text-xs">MK</b><code className="min-w-0 flex-1 break-all rounded-lg bg-[var(--secondary)] px-2 py-1.5 text-xs">{account.password}</code><button type="button" aria-label={`Sao chép mật khẩu tài khoản ${index+1}`} onClick={()=>void copyCredential(account.password,`${p.id}-${index}-password`)} className="grid size-8 shrink-0 place-items-center rounded-lg border border-[var(--border-strong)] hover:bg-[var(--background)]">{copiedCredential===`${p.id}-${index}-password`?"✓":<Copy size={14}/>}</button></div></div></article>)}</div></details></section>}</div><div className="flex items-center gap-2">{p.status==="success"&&p.metadata?.type==="product"&&<button type="button" onClick={()=>download(p.id)} className="neo-button-secondary">Tải sản phẩm <ExternalLink size={15}/></button>}{canHidePurchase(p)&&<button type="button" disabled={historyBusy} onClick={()=>void hideHistory("transaction",p.id)} aria-label="Xóa giao dịch khỏi lịch sử" className="grid size-10 place-items-center rounded-lg border border-[var(--border-strong)] hover:bg-rose-100 disabled:opacity-50"><Trash2 size={15}/></button>}</div></div>)}</div>:<p className="mt-5 border-2 border-dashed border-[var(--border-strong)] p-4 text-sm font-semibold text-[var(--muted)]">Bạn chưa có giao dịch tài khoản nào.</p>}</section>
    <section className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-[var(--border-strong)] bg-[var(--background)] p-6 shadow-[var(--elevation-card)]"><div><h2 className="font-black">Khám phá cửa hàng</h2><p className="mt-1 text-sm font-semibold text-[var(--muted)]">Công cụ số, license key và dịch vụ Coiz.</p></div><Link href="/store" className="neo-button-secondary">Mở cửa hàng <ArrowUpRight size={16}/></Link></section>
  </div></main>;
}
