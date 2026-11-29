"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, CircleDollarSign, Search, Wallet } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";

type WalletAccount = { user_id: string; balance: number; created_at: string; updated_at: string };
type LedgerEntry = { id: string; user_id: string; transaction_id: string; entry_type: string; amount: number; description: string | null; created_at: string };
type Topup = { id: string; user_id: string | null; amount: number; status: string; description: string | null; created_at: string };

const money = (v: number) => `${new Intl.NumberFormat("vi-VN").format(v)} ₫`;
const dateTime = (v: string) => new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(v));
const statusLabels: Record<string, string> = { success: "Thành công", pending: "Đang chờ", failed: "Thất bại", expired: "Hết hạn", late_payment: "Thanh toán trễ" };
const entryLabels: Record<string, string> = { topup: "Nạp tiền", purchase: "Mua hàng", refund: "Hoàn tiền", adjustment: "Điều chỉnh" };
const statusPill = (status: string) => status === "success" ? "bg-[var(--success-bg)] text-[var(--success)]" : status === "pending" || status === "late_payment" ? "bg-[var(--warning-bg)] text-[var(--warning)]" : "bg-[var(--danger-bg)] text-[var(--danger)]";

export default function AdminWallet() {
  const [accounts, setAccounts] = useState<WalletAccount[]>([]);
  const [totalAccounts, setTotalAccounts] = useState(0);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [topups, setTopups] = useState<Topup[]>([]);
  const [stats, setStats] = useState({ totalBalance: 0, accounts: 0, topupSuccess: 0, topupPending: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [q, setQ] = useState("");
  const pageSize = 50;

  const fetchWallet = useCallback(async (p: number, search: string) => {
    const { data } = await supabase.auth.getSession();
    const params = new URLSearchParams({ page: String(p), pageSize: String(pageSize) });
    if (search) params.set("q", search);
    const r = await fetch(`/api/admin/wallet?${params}`, { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, cache: "no-store" });
    const d = await r.json();
    if (!r.ok || !d.success) throw new Error(d.error || "Không tải được ví tiền.");
    return d as { accounts: WalletAccount[]; totalAccounts: number; ledger: LedgerEntry[]; topups: Topup[]; stats: typeof stats };
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const d = await fetchWallet(page, q);
        if (!active) return;
        setAccounts(d.accounts || []); setTotalAccounts(d.totalAccounts || 0);
        setLedger(d.ledger || []); setTopups(d.topups || []); setStats(d.stats);
      } catch (e) { if (active) setNote(e instanceof Error ? e.message : "Không tải được ví tiền."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [page, fetchWallet, q]);

  const totalPages = Math.max(1, Math.ceil(totalAccounts / pageSize));
  const cards = [
    { label: "Tổng số dư trong ví", value: money(stats.totalBalance), note: `${stats.accounts} tài khoản có ví`, icon: Wallet },
    { label: "Đã nạp thành công", value: money(stats.topupSuccess), note: "Tổng tiền nạp ví đã duyệt", icon: CircleDollarSign },
    { label: "Nạp đang chờ", value: String(stats.topupPending), note: "Giao dịch nạp ví chưa duyệt", icon: ArrowDownToLine },
  ];
  return <div className="mx-auto max-w-6xl space-y-6">
    <header><span className="neo-badge"><Wallet size={15}/> QUẢN LÝ VÍ TIỀN</span><h1 className="mt-3 text-3xl font-black uppercase">Ví tiền</h1><p className="mt-2 text-sm font-semibold text-[var(--muted)]">Số dư, sổ ví và lịch sử nạp tiền. Duyệt/từ chối nạp thủ công vẫn làm ở hàng đợi thanh toán trên trang Tổng quan.</p></header>

    <section aria-label="Chỉ số ví" className="grid gap-4 sm:grid-cols-3">
      {cards.map(({ label, value, note: n, icon: Icon }) => <article key={label} className="neo-card p-5"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-extrabold text-[var(--muted)]">{label}</p><p className="mt-3 break-words text-2xl font-black tabular-nums">{loading ? "Đang tải…" : value}</p></div><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><Icon size={19}/></span></div><p className="mt-3 text-xs font-bold text-[var(--muted)]">{n}</p></article>)}
    </section>

    {note && <p role="alert" className="neo-callout neo-callout-warning text-sm font-bold">{note}</p>}

    <section className="neo-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black">Lịch sử nạp ví gần đây</h2>
        <Link href="/admin" className="neo-button-secondary min-h-9 px-3 py-2 text-xs">Mở hàng đợi duyệt thanh toán</Link>
      </div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[var(--background)]"><tr>{["Mã / mô tả", "Khách hàng", "Thời gian", "Trạng thái", "Số tiền"].map((h) => <th key={h} className="px-4 py-3 font-black">{h}</th>)}</tr></thead>
      <tbody>{topups.map((t) => <tr key={t.id} className="border-t border-[var(--border-strong)] hover:bg-[var(--item-hover)]">
        <td className="px-4 py-3"><Link href={`/admin/orders?q=${t.id}`} className="font-black hover:underline">{t.description || t.id.slice(0, 8)}</Link><p className="font-mono text-xs text-[var(--muted)]">{t.id.slice(0, 8)}</p></td>
        <td className="px-4 py-3 font-mono text-xs">{t.user_id ? `${t.user_id.slice(0, 8)}…` : "Khách"}</td>
        <td className="whitespace-nowrap px-4 py-3">{dateTime(t.created_at)}</td>
        <td className="px-4 py-3"><span className={`neo-badge ${statusPill(t.status)}`}>{statusLabels[t.status] || t.status}</span></td>
        <td className="whitespace-nowrap px-4 py-3 text-right font-black">{money(t.amount)}</td>
      </tr>)}</tbody></table>
      {!loading && topups.length === 0 && <p className="p-6 text-sm font-bold">Chưa có giao dịch nạp ví nào.</p>}</div>
    </section>

    <section className="neo-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <h2 className="text-xl font-black">Số dư các ví</h2>
        <label className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"/><input value={q} onChange={(e) => { setLoading(true); setQ(e.target.value); setPage(1); }} placeholder="Tìm user id…" className="neo-field pl-10 !py-2 text-sm"/></label>
      </div>
      <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-[var(--background)]"><tr>{["Khách hàng", "Số dư", "Mở ví", "Cập nhật"].map((h) => <th key={h} className="px-4 py-3 font-black">{h}</th>)}</tr></thead>
      <tbody>{accounts.map((a) => <tr key={a.user_id} className="border-t border-[var(--border-strong)] hover:bg-[var(--item-hover)]">
        <td className="break-all px-4 py-3 font-mono text-xs">{a.user_id}</td>
        <td className="whitespace-nowrap px-4 py-3 text-right font-black">{money(a.balance)}</td>
        <td className="whitespace-nowrap px-4 py-3">{dateTime(a.created_at)}</td>
        <td className="whitespace-nowrap px-4 py-3">{dateTime(a.updated_at)}</td>
      </tr>)}</tbody></table>
      {loading && <p className="p-6 text-sm font-bold">Đang tải ví…</p>}
      {!loading && accounts.length === 0 && <p className="p-6 text-sm font-bold">Chưa có ví nào.</p>}</div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-strong)] p-4">
        <span className="text-sm font-bold">Trang {page} / {totalPages} · {totalAccounts} ví</span>
        <div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => { setLoading(true); setPage(page - 1); }} className="neo-button-secondary min-h-9 px-3 py-2 text-xs disabled:opacity-50">Trang trước</button><button type="button" disabled={page >= totalPages} onClick={() => { setLoading(true); setPage(page + 1); }} className="neo-button-secondary min-h-9 px-3 py-2 text-xs disabled:opacity-50">Trang sau</button></div>
      </div>
    </section>

    <section className="neo-card overflow-hidden">
      <h2 className="p-4 text-xl font-black">Sổ ví gần đây</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[var(--background)]"><tr>{["Loại", "Khách hàng", "Mô tả", "Thời gian", "Số tiền"].map((h) => <th key={h} className="px-4 py-3 font-black">{h}</th>)}</tr></thead>
      <tbody>{ledger.map((e) => <tr key={e.id} className="border-t border-[var(--border-strong)] hover:bg-[var(--item-hover)]">
        <td className="px-4 py-3"><span className="neo-badge">{entryLabels[e.entry_type] || e.entry_type}</span></td>
        <td className="px-4 py-3 font-mono text-xs">{e.user_id.slice(0, 8)}…</td>
        <td className="max-w-64 truncate px-4 py-3">{e.description || "—"}</td>
        <td className="whitespace-nowrap px-4 py-3">{dateTime(e.created_at)}</td>
        <td className="whitespace-nowrap px-4 py-3 text-right font-black">{money(e.amount)}</td>
      </tr>)}</tbody></table>
      {!loading && ledger.length === 0 && <p className="p-6 text-sm font-bold">Chưa có mục nào trong sổ ví.</p>}</div>
    </section>
  </div>;
}
