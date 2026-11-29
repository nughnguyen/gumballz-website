"use client";

import { useCallback, useEffect, useState } from "react";
import { Dices, Plus, Save, Trash2 } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";

type Segment = { label: string; type: "wallet" | "account"; color: string; weight: number; amount?: number; offer_id?: string };
type Spin = { id: string; user_id: string; prize_type: string; prize_label: string; prize_amount: number | null; offer_id: string | null; transaction_id: string | null; created_at: string };

const money = (v: number) => `${new Intl.NumberFormat("vi-VN").format(v)} ₫`;
const dateTime = (v: string) => new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(v));
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const field = "neo-field mt-1 w-full";
const emptySegment = (): Segment => ({ label: "", type: "wallet", color: "#2563eb", weight: 1, amount: 0 });

export default function AdminLuckyWheel() {
  const [enabled, setEnabled] = useState(false);
  const [cost, setCost] = useState(0);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [spins, setSpins] = useState<Spin[]>([]);
  const [offerTitles, setOfferTitles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const fetchWheel = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const r = await fetch("/api/admin/lucky-wheel", { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, cache: "no-store" });
    const d = await r.json();
    if (!r.ok || !d.success) throw new Error(d.error || "Không tải được vòng quay.");
    return d as { config?: { is_enabled?: boolean; spin_cost_vnd?: number; segments?: Array<Record<string, unknown>> }; spins?: Spin[]; offerTitles?: Record<string, string> };
  }, []);

  const applyWheel = useCallback((d: { config?: { is_enabled?: boolean; spin_cost_vnd?: number; segments?: Array<Record<string, unknown>> }; spins?: Spin[]; offerTitles?: Record<string, string> }) => {
    setEnabled(Boolean(d.config?.is_enabled));
    setCost(Number(d.config?.spin_cost_vnd) || 0);
    setSegments(Array.isArray(d.config?.segments) ? d.config.segments.map((s: Record<string, unknown>) => ({
      label: String(s.label || ""), type: s.type === "account" ? "account" as const : "wallet" as const,
      color: typeof s.color === "string" ? s.color : "#2563eb", weight: Number(s.weight) || 1,
      amount: s.type === "wallet" ? Number(s.amount) || 0 : undefined,
      offer_id: s.type === "account" ? String(s.offer_id || "") : undefined,
    })) : []);
    setSpins(d.spins || []); setOfferTitles(d.offerTitles || {});
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const d = await fetchWheel();
        if (!active) return;
        applyWheel(d);
      } catch (e) { if (active) setNote(e instanceof Error ? e.message : "Không tải được vòng quay."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [fetchWheel, applyWheel]);

  async function load() {
    try {
      const d = await fetchWheel();
      applyWheel(d);
    } catch (e) { setNote(e instanceof Error ? e.message : "Không tải được vòng quay."); }
    finally { setLoading(false); }
  }

  function updateSegment(i: number, patch: Partial<Segment>) {
    setSegments((prev) => prev.map((s, idx) => {
      if (idx !== i) return s;
      const next = { ...s, ...patch };
      if (patch.type === "wallet") { delete next.offer_id; next.amount = next.amount ?? 0; }
      if (patch.type === "account") { delete next.amount; next.offer_id = next.offer_id ?? ""; }
      return next;
    }));
  }

  async function save() {
    setBusy(true); setLoading(true); setNote("");
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/admin/lucky-wheel", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${data.session?.access_token || ""}`, "Content-Type": "application/json" },
        body: JSON.stringify({ is_enabled: enabled, spin_cost_vnd: cost, segments }),
      });
      const d = await r.json();
      if (!r.ok || !d.success) throw new Error(d.error || "Không lưu được cấu hình.");
      setNote("Đã lưu cấu hình vòng quay.");
      await load();
    } catch (e) { setNote(e instanceof Error ? e.message : "Không lưu được cấu hình."); }
    finally { setBusy(false); }
  }

  return <div className="mx-auto max-w-6xl space-y-6">
    <header><span className="neo-badge"><Dices size={15}/> QUẢN LÝ VÒNG QUAY</span><h1 className="mt-3 text-3xl font-black uppercase">Vòng quay may mắn</h1><p className="mt-2 text-sm font-semibold text-[var(--muted)]">Bật/tắt vòng quay, phí mỗi lượt và danh sách giải thưởng. Logic quay (hàm spin_lucky_wheel) không đổi — trang này chỉ sửa cấu hình và xem lịch sử quay.</p></header>

    {note && <p role="status" className="neo-callout text-sm font-bold">{note}</p>}
    {loading && <p className="text-sm font-bold">Đang tải cấu hình…</p>}

    <section className="neo-card space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex min-w-40 flex-1 cursor-pointer items-center gap-3 text-sm font-bold">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="size-5 accent-[var(--primary)]"/> Bật vòng quay
        </label>
        <label className="min-w-48 flex-1 text-sm font-bold">Phí mỗi lượt (VNĐ)<input type="number" min={0} value={cost} onChange={(e) => setCost(Number(e.target.value) || 0)} className={field}/></label>
      </div>
      <p className="text-xs font-semibold text-[var(--muted)]">Vòng quay chỉ hoạt động khi đang bật và có ít nhất 2 giải thưởng. Giải account phải trỏ tới offer individual đang bán và còn hàng — hệ thống sẽ kiểm tra khi lưu.</p>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black">Giải thưởng ({segments.length})</h2><button type="button" onClick={() => setSegments((p) => [...p, emptySegment()])} className="neo-button-secondary min-h-9 px-3 py-2 text-xs"><Plus size={14}/> Thêm giải</button></div>
        <ul className="mt-3 space-y-3">
          {segments.map((s, i) => <li key={i} className="rounded-2xl border border-[var(--border-strong)] bg-[var(--background)] p-4">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="text-sm font-bold">Tên giải<input value={s.label} maxLength={60} onChange={(e) => updateSegment(i, { label: e.target.value })} className={field} placeholder="Ví dụ: 50.000đ vào ví"/></label>
              <label className="text-sm font-bold">Loại giải<select value={s.type} onChange={(e) => updateSegment(i, { type: e.target.value as Segment["type"] })} className={field}><option value="wallet">Tiền vào ví</option><option value="account">Tài khoản game</option></select></label>
              <label className="text-sm font-bold">Tỉ lệ (weight)<input type="number" min={0.1} step={0.1} value={s.weight} onChange={(e) => updateSegment(i, { weight: Number(e.target.value) || 0 })} className={field}/></label>
              {s.type === "wallet"
                ? <label className="text-sm font-bold">Số tiền ví (VNĐ)<input type="number" min={0} value={s.amount ?? 0} onChange={(e) => updateSegment(i, { amount: Number(e.target.value) || 0 })} className={field}/></label>
                : <label className="text-sm font-bold sm:col-span-2">Offer ID tài khoản game<input value={s.offer_id || ""} onChange={(e) => updateSegment(i, { offer_id: e.target.value.trim() })} className={field} placeholder="UUID của offer individual"/><span className="mt-1 block text-xs font-semibold text-[var(--muted)]">{s.offer_id && !uuidPattern.test(s.offer_id) ? "Offer ID chưa đúng định dạng UUID." : s.offer_id ? "Định dạng UUID hợp lệ." : ""}</span></label>}
              <label className="text-sm font-bold">Màu ô quay<input type="color" value={s.color} onChange={(e) => updateSegment(i, { color: e.target.value })} className="neo-field mt-1 h-11 w-full cursor-pointer p-1"/></label>
            </div>
            <button type="button" onClick={() => setSegments((p) => p.filter((_, idx) => idx !== i))} className="neo-button-secondary mt-3 min-h-9 px-3 py-2 text-xs"><Trash2 size={14}/> Xóa giải này</button>
          </li>)}
        </ul>
        {segments.length === 0 && <p className="py-4 text-sm font-bold">Chưa có giải thưởng nào — vòng quay sẽ không hoạt động.</p>}
      </div>

      <button type="button" onClick={() => void save()} disabled={busy} className="neo-button disabled:opacity-50"><Save size={17}/>{busy ? "Đang lưu…" : "Lưu cấu hình"}</button>
    </section>

    <section className="neo-card overflow-hidden">
      <h2 className="p-4 text-xl font-black">Lịch sử quay gần đây ({spins.length})</h2>
      <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-[var(--background)]"><tr>{["Giải trúng", "Loại", "Khách hàng", "Thời gian", "Số tiền"].map((h) => <th key={h} className="px-4 py-3 font-black">{h}</th>)}</tr></thead>
      <tbody>{spins.map((s) => <tr key={s.id} className="border-t border-[var(--border-strong)] hover:bg-[var(--item-hover)]">
        <td className="px-4 py-3"><p className="font-black">{s.prize_label}</p>{s.offer_id && <p className="text-xs text-[var(--muted)]">{offerTitles[s.offer_id] || s.offer_id.slice(0, 8)}</p>}</td>
        <td className="px-4 py-3"><span className="neo-badge">{s.prize_type === "wallet" ? "Tiền ví" : "Tài khoản"}</span></td>
        <td className="px-4 py-3 font-mono text-xs">{s.user_id.slice(0, 8)}…</td>
        <td className="whitespace-nowrap px-4 py-3">{dateTime(s.created_at)}</td>
        <td className="whitespace-nowrap px-4 py-3 text-right font-black">{s.prize_amount ? money(s.prize_amount) : "—"}</td>
      </tr>)}</tbody></table>
      {spins.length === 0 && <p className="p-6 text-sm font-bold">Chưa có lượt quay nào.</p>}</div>
    </section>
  </div>;
}
