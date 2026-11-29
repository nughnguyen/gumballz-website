"use client";

import { useCallback, useEffect, useState } from "react";
import { Ban, Search, UserCheck, Users } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";

type AdminUser = {
  id: string; email: string; createdAt: string; lastSignInAt: string | null; banned: boolean;
  totalSpent: number; orderCount: number; lastOrder: string;
};

const money = (v: number) => `${new Intl.NumberFormat("vi-VN").format(v)} ₫`;
const dateTime = (v: string) => v ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(v)) : "—";

export default function AdminUsers() {
  const [items, setItems] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [note, setNote] = useState("");
  const [q, setQ] = useState("");
  const [authAvailable, setAuthAvailable] = useState(true);
  const [busyId, setBusyId] = useState("");
  const pageSize = 50;

  const fetchUsers = useCallback(async (p: number, search: string) => {
    const { data } = await supabase.auth.getSession();
    const params = new URLSearchParams({ page: String(p), pageSize: String(pageSize) });
    if (search) params.set("q", search);
    const r = await fetch(`/api/admin/users?${params}`, { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, cache: "no-store" });
    const d = await r.json();
    if (!r.ok || !d.success) throw new Error(d.error || "Không tải được người dùng.");
    return { items: (d.data || []) as AdminUser[], total: d.total || 0, authAvailable: d.authAvailable !== false };
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const result = await fetchUsers(page, q);
        if (!active) return;
        setItems(result.items); setTotal(result.total); setAuthAvailable(result.authAvailable);
      } catch (e) { if (active) setNote(e instanceof Error ? e.message : "Không tải được người dùng."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [page, fetchUsers, q]);

  async function load(p: number, search: string) {
    try {
      const result = await fetchUsers(p, search);
      setItems(result.items); setTotal(result.total); setAuthAvailable(result.authAvailable);
    } catch (e) { setNote(e instanceof Error ? e.message : "Không tải được người dùng."); }
    finally { setLoading(false); }
  }

  async function setBan(user: AdminUser, ban: boolean) {
    if (!window.confirm(ban ? `Khóa tài khoản ${user.email || user.id}? Tài khoản bị khóa sẽ không đăng nhập được.` : `Mở khóa tài khoản ${user.email || user.id}?`)) return;
    setBusyId(user.id); setLoading(true);
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/admin/users", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ userId: user.id, action: ban ? "ban" : "unban" }) });
      const d = await r.json();
      if (!r.ok || !d.success) throw new Error(d.error || "Không cập nhật được tài khoản.");
      setNote(ban ? "Đã khóa tài khoản." : "Đã mở khóa tài khoản.");
      await load(page, q);
    } catch (e) { setNote(e instanceof Error ? e.message : "Không cập nhật được tài khoản."); }
    finally { setBusyId(""); }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return <div className="mx-auto max-w-6xl space-y-6">
    <header><span className="neo-badge"><Users size={15}/> QUẢN LÝ NGƯỜI DÙNG</span><h1 className="mt-3 text-3xl font-black uppercase">Người dùng</h1><p className="mt-2 text-sm font-semibold text-[var(--muted)]">Khách đã có giao dịch và tài khoản đăng ký. Khóa/mở tài khoản dùng Supabase Auth.</p></header>

    {!authAvailable && <p className="neo-callout neo-callout-warning text-sm font-bold">Chưa cấu hình SUPABASE_SERVICE_KEY nên email, ngày đăng ký và nút khóa/mở tài khoản chưa khả dụng — danh sách dưới chỉ tổng hợp từ giao dịch. Thêm service key vào biến môi trường rồi deploy lại để bật đủ tính năng.</p>}
    <p className="neo-callout text-sm font-bold">Danh sách quản trị viên (ADMIN_EMAILS) vẫn giữ trong biến môi trường, không sửa được ở đây — chỉ tài khoản trong danh sách đó mới vào được trang admin.</p>

    <section className="neo-card flex flex-wrap gap-3 p-4">
      <label className="relative min-w-56 flex-1"><Search size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"/><input value={q} onChange={(e) => { setLoading(true); setQ(e.target.value); setPage(1); }} placeholder="Tìm email hoặc user id…" className="neo-field pl-11"/></label>
      <span className="neo-badge self-center">{total} người dùng</span>
    </section>

    {note && <p role="status" className="neo-callout text-sm font-bold">{note}</p>}

    <section className="neo-card overflow-hidden">
      <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead className="bg-[var(--background)]"><tr>{["Người dùng", "Đăng ký", "Đăng nhập gần nhất", "Đơn hàng", "Đã chi", "Trạng thái", ""].map((h) => <th key={h} className="px-4 py-3 font-black">{h}</th>)}</tr></thead>
      <tbody>{items.map((u) => <tr key={u.id} className="border-t border-[var(--border-strong)] hover:bg-[var(--item-hover)]">
        <td className="max-w-64 px-4 py-3"><p className="truncate font-black">{u.email || "Chưa rõ email"}</p><p className="font-mono text-xs text-[var(--muted)]">{u.id.slice(0, 8)}…</p></td>
        <td className="whitespace-nowrap px-4 py-3">{dateTime(u.createdAt)}</td>
        <td className="whitespace-nowrap px-4 py-3">{dateTime(u.lastSignInAt || "")}</td>
        <td className="px-4 py-3 text-right font-black">{u.orderCount}</td>
        <td className="whitespace-nowrap px-4 py-3 text-right font-black">{money(u.totalSpent)}</td>
        <td className="px-4 py-3">{u.banned ? <span className="neo-badge bg-[var(--danger-bg)] text-[var(--danger)]">Đã khóa</span> : <span className="neo-badge bg-[var(--success-bg)] text-[var(--success)]">Hoạt động</span>}</td>
        <td className="px-4 py-3 text-right">{authAvailable && <button type="button" onClick={() => void setBan(u, !u.banned)} disabled={busyId === u.id} className="neo-button-secondary min-h-9 px-3 py-2 text-xs disabled:opacity-50">{u.banned ? <><UserCheck size={14}/> Mở khóa</> : <><Ban size={14}/> Khóa</>}</button>}</td>
      </tr>)}</tbody></table>
      {loading && <p className="p-6 text-sm font-bold">Đang tải người dùng…</p>}
      {!loading && items.length === 0 && <p className="p-6 text-sm font-bold">Chưa có người dùng nào.</p>}</div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-strong)] p-4">
        <span className="text-sm font-bold">Trang {page} / {totalPages}</span>
        <div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => { setLoading(true); setPage(page - 1); }} className="neo-button-secondary min-h-9 px-3 py-2 text-xs disabled:opacity-50">Trang trước</button><button type="button" disabled={page >= totalPages} onClick={() => { setLoading(true); setPage(page + 1); }} className="neo-button-secondary min-h-9 px-3 py-2 text-xs disabled:opacity-50">Trang sau</button></div>
      </div>
    </section>
  </div>;
}
