"use client";
import { useEffect, useState } from "react";
import { Info, X } from "lucide-react";

type Kind = "mystery" | "individual" | "community";
type Notice = { title: string; body: string; is_enabled: boolean };

/** Thông báo danh mục: banner vàng inline ở đầu trang danh mục acc game
 *  (không chặn màn hình như modal). Nội dung do admin đặt ở /admin/content,
 *  đọc từ /api/game-accounts/notices. Đóng = ẩn trong phiên, "Ẩn trong
 *  2 tiếng" = ẩn bằng localStorage. */
export default function CategoryNotice({ type }: { type: Kind }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let active = true;
    const hiddenKey = `gz-account-notice-until-${type}`;
    const closedKey = `gz-account-notice-closed-${type}`;
    if (sessionStorage.getItem(closedKey) === "1" || Number(localStorage.getItem(hiddenKey) || 0) > Date.now()) return;
    void fetch(`/api/game-accounts/notices?type=${type}`, { cache: "no-store" }).then(r => r.json()).then(result => {
      if (active && result.success && result.data?.is_enabled && result.data.body?.trim()) { setNotice(result.data); setOpen(true); }
    }).catch(() => {});
    return () => { active = false; };
  }, [type]);
  function close() { sessionStorage.setItem(`gz-account-notice-closed-${type}`, "1"); setOpen(false); }
  function hideTwoHours() { localStorage.setItem(`gz-account-notice-until-${type}`, String(Date.now() + 2 * 60 * 60 * 1000)); setOpen(false); }
  if (!open || !notice) return null;
  return <aside className="mb-5 rounded-2xl border border-[var(--border-strong)] bg-[var(--warning-bg)] p-4 shadow-[var(--elevation-card)] sm:p-5" role="status" aria-labelledby="account-category-notice-title">
    <div className="flex items-start gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--warning)]/10 text-[var(--warning)]"><Info size={20} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-black uppercase tracking-widest text-[var(--warning)]">Thông tin danh mục</p>
        <h2 id="account-category-notice-title" className="mt-1 text-base font-black text-[var(--foreground)]">{notice.title}</h2>
        <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-[var(--muted)]">{notice.body}</p>
      </div>
      <button type="button" onClick={close} aria-label="Đóng thông báo" className="shrink-0 rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--item-hover)]"><X size={18} /></button>
    </div>
    <div className="mt-3 flex justify-end">
      <button type="button" onClick={hideTwoHours} className="text-xs font-bold text-[var(--warning)] underline underline-offset-2 hover:opacity-80">Ẩn thông báo này trong 2 tiếng</button>
    </div>
  </aside>;
}
