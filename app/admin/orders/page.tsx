"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, ShoppingBag, Trash2 } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";

type Order = {
  id: string; user_id: string | null; amount: number; status: string; method: string | null;
  description: string | null; metadata: Record<string, unknown>; created_at: string;
};

const money = (v: number) => `${new Intl.NumberFormat("vi-VN").format(v)} ₫`;
const dateTime = (v: string) => new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(v));
const statusLabels: Record<string, string> = { success: "Thành công", pending: "Đang chờ", failed: "Thất bại", expired: "Hết hạn", late_payment: "Thanh toán trễ", ignored_code_not_found: "Không tìm thấy mã" };
const typeLabels: Record<string, string> = {
  product: "Sản phẩm", key: "Key", wallet_topup: "Nạp ví",
  game_account_offer_purchase: "Tài khoản game", external_game_account: "Acc ngoài",
  lucky_wheel_spin_fee: "Phí quay", lucky_wheel_prize: "Trúng quay",
};
const orderType = (o: Order) => typeof o.metadata?.type === "string" ? o.metadata.type : "—";
const statusPill = (status: string) => status === "success" ? "bg-[var(--success-bg)] text-[var(--success)]" : status === "pending" || status === "late_payment" ? "bg-[var(--warning-bg)] text-[var(--warning)]" : "bg-[var(--danger-bg)] text-[var(--danger)]";
const orderTitle = (o: Order) =>
  typeof o.metadata?.product_title === "string" ? o.metadata.product_title
  : typeof o.metadata?.offer_title === "string" ? o.metadata.offer_title
  : orderType(o) === "wallet_topup" ? "Nạp ví"
  : o.description || "Giao dịch";

/** Admin giao acc thủ công cho đơn mua acc game đã thanh toán: nhập TK/MK
 *  (+ tin nhắn cho khách) vào đúng mã đơn, khách nhận acc ngay ở trang Đã mua. */
function DeliverAccountForm({ order, onDone }: { order: Order; onDone: () => void }) {
  const existing = (order.metadata?.game_account_delivery as { username?: string; password?: string } | undefined)
    || (Array.isArray(order.metadata?.game_account_deliveries) ? (order.metadata.game_account_deliveries as { username?: string; password?: string }[])[0] : undefined);
  const [username, setUsername] = useState(typeof existing?.username === "string" ? existing.username : "");
  const [password, setPassword] = useState(typeof existing?.password === "string" ? existing.password : "");
  const [message, setMessage] = useState(typeof order.metadata?.admin_message === "string" ? (order.metadata.admin_message as string) : "");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const delivered = !!existing?.username;
  async function submit() {
    setBusy(true); setNote("");
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/admin/game-accounts/deliver", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ transactionId: order.id, username, password, message }) });
      const d = await r.json();
      if (!r.ok || !d.success) throw new Error(d.error || "Không giao được acc.");
      setNote("Đã giao acc cho khách — khách thấy TK/MK ngay ở trang Đã mua.");
      onDone();
    } catch (e) { setNote(e instanceof Error ? e.message : "Không giao được acc."); }
    finally { setBusy(false); }
  }
  return <div className="mt-5 rounded-2xl border border-[var(--border-strong)] bg-[var(--background)] p-4">
    <h3 className="text-sm font-black">Giao tài khoản cho khách {delivered && <span className="ml-1 rounded-full bg-[var(--success-bg)] px-2 py-0.5 text-xs text-[var(--success)]">Đã giao</span>}</h3>
    <p className="mt-1 text-xs leading-5 text-[var(--muted)]">Nhập TK/MK vào đúng mã đơn này rồi bấm Giao acc — khách nhận acc ngay ở trang Đã mua, kèm tin nhắn bên dưới (nếu có).</p>
    <div className="mt-3 grid gap-3 sm:grid-cols-2">
      <label className="block text-sm font-bold">Tài khoản (TK)<input value={username} onChange={(e) => setUsername(e.target.value)} className="neo-field mt-1 w-full" autoComplete="off" /></label>
      <label className="block text-sm font-bold">Mật khẩu (MK)<input value={password} onChange={(e) => setPassword(e.target.value)} className="neo-field mt-1 w-full" autoComplete="off" /></label>
    </div>
    <label className="mt-3 block text-sm font-bold">Tin nhắn đi kèm (không bắt buộc)<textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={2} className="neo-field mt-1 w-full" placeholder="VD: Acc đã đổi mail, nhớ đổi MK sau khi đăng nhập…" /></label>
    {note && <p role="status" className="mt-3 text-sm font-bold">{note}</p>}
    <button type="button" onClick={() => void submit()} disabled={busy} className="neo-button mt-3 min-h-9 px-4 py-2 text-xs disabled:opacity-50">{busy ? "Đang giao…" : delivered ? "Cập nhật acc đã giao" : "Giao acc cho khách"}</button>
  </div>;
}

export default function AdminOrders() {
  const [items, setItems] = useState<Order[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [selected, setSelected] = useState<Order | null>(null);
  const [deletingId, setDeletingId] = useState("");
  const pageSize = 50;

  const fetchOrders = useCallback(async (p: number, search: string, st: string, ty: string) => {
    const { data } = await supabase.auth.getSession();
    const params = new URLSearchParams({ page: String(p), pageSize: String(pageSize) });
    if (search) params.set("q", search);
    if (st) params.set("status", st);
    if (ty) params.set("type", ty);
    const r = await fetch(`/api/admin/orders?${params}`, { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, cache: "no-store" });
    const d = await r.json();
    if (!r.ok || !d.success) throw new Error(d.error || "Không tải được đơn hàng.");
    return { items: (d.data || []) as Order[], total: d.total || 0 };
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const result = await fetchOrders(page, q, status, type);
        if (!active) return;
        setItems(result.items); setTotal(result.total);
      } catch (e) { if (active) setNote(e instanceof Error ? e.message : "Không tải được đơn hàng."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [page, fetchOrders, q, status, type]);

  async function load(p: number, search: string, st: string, ty: string) {
    try {
      const result = await fetchOrders(p, search, st, ty);
      setItems(result.items); setTotal(result.total);
    } catch (e) { setNote(e instanceof Error ? e.message : "Không tải được đơn hàng."); }
    finally { setLoading(false); }
  }

  async function remove(order: Order) {
    if (!window.confirm(`Xóa đơn ${order.description || order.id}? Chỉ đơn chưa thanh toán mới được xóa.`)) return;
    setDeletingId(order.id); setLoading(true);
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/admin/transactions", { method: "DELETE", headers: { Authorization: `Bearer ${data.session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ transactionId: order.id }) });
      const d = await r.json();
      if (!r.ok || !d.success) throw new Error(d.error || "Không xóa được đơn.");
      setSelected(null);
      await load(page, q, status, type);
    } catch (e) { setNote(e instanceof Error ? e.message : "Không xóa được đơn."); }
    finally { setDeletingId(""); }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return <div className="mx-auto max-w-6xl space-y-6">
    <header><span className="neo-badge"><ShoppingBag size={15}/> QUẢN LÝ ĐƠN HÀNG</span><h1 className="mt-3 text-3xl font-black uppercase">Đơn hàng</h1><p className="mt-2 text-sm font-semibold text-[var(--muted)]">Toàn bộ giao dịch: tìm kiếm, lọc theo trạng thái/loại, xem chi tiết và xóa đơn chưa thanh toán.</p></header>

    <section className="neo-card flex flex-wrap gap-3 p-4">
      <label className="relative min-w-56 flex-1"><Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"/><input value={q} onChange={(e) => { setLoading(true); setQ(e.target.value); setPage(1); }} placeholder="Tìm mã đơn, mã giao dịch, user id…" className="neo-field pl-11"/></label>
      <select value={status} onChange={(e) => { setLoading(true); setStatus(e.target.value); setPage(1); }} className="neo-field w-auto" aria-label="Lọc trạng thái">
        <option value="">Tất cả trạng thái</option>{Object.entries(statusLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <select value={type} onChange={(e) => { setLoading(true); setType(e.target.value); setPage(1); }} className="neo-field w-auto" aria-label="Lọc loại đơn">
        <option value="">Tất cả loại</option>{Object.entries(typeLabels).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
      <span className="neo-badge self-center">{total} đơn</span>
    </section>

    {note && <p role="alert" className="neo-callout neo-callout-warning text-sm font-bold">{note}</p>}

    <section className="neo-card overflow-hidden">
      <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-[var(--background)]"><tr>{["Đơn hàng", "Khách hàng", "Loại", "Thời gian", "Trạng thái", "Số tiền", ""].map((h) => <th key={h} className="px-4 py-3 font-black">{h}</th>)}</tr></thead>
      <tbody>{items.map((o) => <tr key={o.id} onClick={() => setSelected(o)} className="cursor-pointer border-t border-[var(--border-strong)] hover:bg-[var(--item-hover)]">
        <td className="max-w-64 px-4 py-3"><p className="truncate font-black">{orderTitle(o)}</p><p className="font-mono text-xs text-[var(--muted)]">{o.description || o.id.slice(0, 8)}</p></td>
        <td className="px-4 py-3 font-mono text-xs">{o.user_id ? `${o.user_id.slice(0, 8)}…` : "Khách"}</td>
        <td className="px-4 py-3">{typeLabels[orderType(o)] || orderType(o)}</td>
        <td className="whitespace-nowrap px-4 py-3">{dateTime(o.created_at)}</td>
        <td className="px-4 py-3"><span className={`neo-badge ${statusPill(o.status)}`}>{statusLabels[o.status] || o.status}</span></td>
        <td className="whitespace-nowrap px-4 py-3 text-right font-black">{money(o.amount)}</td>
        <td className="px-4 py-3 text-right">{o.status !== "success" && <button type="button" onClick={(e) => { e.stopPropagation(); void remove(o); }} disabled={!!deletingId} className="neo-button-secondary min-h-9 px-3 py-2 text-xs disabled:opacity-50"><Trash2 size={14}/> Xóa</button>}</td>
      </tr>)}</tbody></table>
      {loading && <p className="p-6 text-sm font-bold">Đang tải đơn hàng…</p>}
      {!loading && items.length === 0 && <p className="p-6 text-sm font-bold">Chưa có đơn hàng nào khớp bộ lọc.</p>}</div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-strong)] p-4">
        <span className="text-sm font-bold">Trang {page} / {totalPages}</span>
        <div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => { setLoading(true); setPage(page - 1); }} className="neo-button-secondary min-h-9 px-3 py-2 text-xs disabled:opacity-50">Trang trước</button><button type="button" disabled={page >= totalPages} onClick={() => { setLoading(true); setPage(page + 1); }} className="neo-button-secondary min-h-9 px-3 py-2 text-xs disabled:opacity-50">Trang sau</button></div>
      </div>
    </section>

    {selected && <section className="neo-card p-5 sm:p-6" aria-label="Chi tiết đơn hàng">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-black tracking-widest">CHI TIẾT ĐƠN</p><h2 className="mt-1 break-words text-xl font-black">{orderTitle(selected)}</h2></div><button type="button" onClick={() => setSelected(null)} className="neo-button-secondary min-h-9 px-3 py-2 text-xs">Đóng</button></div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="font-bold text-[var(--muted)]">Mã giao dịch</dt><dd className="break-all font-mono text-xs">{selected.id}</dd></div>
        <div><dt className="font-bold text-[var(--muted)]">Mã đơn / mô tả</dt><dd className="font-bold">{selected.description || "—"}</dd></div>
        <div><dt className="font-bold text-[var(--muted)]">Khách hàng (user id)</dt><dd className="break-all font-mono text-xs">{selected.user_id || "Khách vãng lai"}</dd></div>
        <div><dt className="font-bold text-[var(--muted)]">Phương thức</dt><dd className="font-bold">{selected.method || "—"}</dd></div>
        <div><dt className="font-bold text-[var(--muted)]">Số tiền</dt><dd className="font-black">{money(selected.amount)}</dd></div>
        <div><dt className="font-bold text-[var(--muted)]">Trạng thái</dt><dd><span className={`neo-badge ${statusPill(selected.status)}`}>{statusLabels[selected.status] || selected.status}</span></dd></div>
        <div><dt className="font-bold text-[var(--muted)]">Thời gian</dt><dd className="font-bold">{dateTime(selected.created_at)}</dd></div>
      </dl>
      <details className="mt-4"><summary className="cursor-pointer text-sm font-black">Dữ liệu kèm theo (metadata)</summary><pre className="neo-code mt-2 max-h-72 overflow-auto text-xs">{JSON.stringify(selected.metadata || {}, null, 2)}</pre></details>
      {orderType(selected) === "game_account_offer_purchase" && selected.status === "success" && <DeliverAccountForm order={selected} onDone={() => void load(page, q, status, type)} />}
      {selected.status !== "success" && <button type="button" onClick={() => void remove(selected)} disabled={!!deletingId} className="neo-button-secondary mt-4 min-h-9 px-3 py-2 text-xs disabled:opacity-50"><Trash2 size={14}/> Xóa đơn này</button>}
    </section>}
  </div>;
}
