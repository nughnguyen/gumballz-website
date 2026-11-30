"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Info, X } from "lucide-react";

type Kind = "mystery" | "individual" | "community";
type Notice = { title: string; body: string; is_enabled: boolean };

// Kiểu popup giống modal promotion lúc vào web: hiện sau 1.2s, nền mờ,
// bấm nền/Escape/X để đóng. Nội dung do admin đặt ở /admin/content,
// đọc từ /api/game-accounts/notices. Đóng = ẩn trong phiên,
// "Ẩn trong 2 tiếng" = ẩn bằng localStorage.
const SHOW_DELAY_MS = 1200;

export default function CategoryNotice({ type }: { type: Kind }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const hiddenKey = `gz-account-notice-until-${type}`;
    const closedKey = `gz-account-notice-closed-${type}`;
    if (sessionStorage.getItem(closedKey) === "1" || Number(localStorage.getItem(hiddenKey) || 0) > Date.now()) return;
    let timer: number | undefined;
    void fetch(`/api/game-accounts/notices?type=${type}`, { cache: "no-store" }).then(r => r.json()).then(result => {
      if (active && result.success && result.data?.is_enabled && result.data.body?.trim()) {
        setNotice(result.data);
        timer = window.setTimeout(() => { if (active) setOpen(true); }, SHOW_DELAY_MS);
      }
    }).catch(() => {});
    return () => { active = false; if (timer !== undefined) window.clearTimeout(timer); };
  }, [type]);

  const close = useCallback(() => {
    sessionStorage.setItem(`gz-account-notice-closed-${type}`, "1");
    setOpen(false);
  }, [type]);

  function hideTwoHours() {
    localStorage.setItem(`gz-account-notice-until-${type}`, String(Date.now() + 2 * 60 * 60 * 1000));
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (prev && document.contains(prev)) prev.focus();
    };
  }, [open, close]);

  if (!open || !notice) return null;
  return <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
    <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="account-category-notice-title" className="animate-pop-in max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-2xl outline-none sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--warning)]/10 text-[var(--warning)]"><Info size={20} /></span>
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-[var(--warning)]">Thông tin danh mục</p>
            <h2 id="account-category-notice-title" className="mt-1 text-xl font-black text-[var(--foreground)]">{notice.title}</h2>
          </div>
        </div>
        <button type="button" onClick={close} aria-label="Đóng thông báo" className="shrink-0 rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--item-hover)]"><X size={19} /></button>
      </div>
      <div className="mt-4 whitespace-pre-line break-words text-sm leading-6 text-[var(--muted)]">{notice.body}</div>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={hideTwoHours} className="neo-button-secondary">Ẩn trong 2 tiếng</button>
        <button type="button" onClick={close} className="neo-button">Đóng</button>
      </div>
    </div>
  </div>;
}
