"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Info, X } from "lucide-react";

type Kind = "mystery" | "individual" | "community";
type Notice = { title: string; body: string; is_enabled: boolean };

// Popup kiểu modal promotion lúc vào web (TelegramBanner — port 1:1 modal
// của Chocode): hiện sau 1.2s, nền mờ + blur, khung 450px, đầu là khối
// gradient xanh Ocean với tiêu đề trắng, nút X tròn nổi góc phải, dưới là
// nội dung + hàng cuối: tick "Ẩn trong 2 tiếng" (lưu ngay như tick "Không
// hiển thị lại" của promotion) và nút Đóng. Nội dung do admin đặt ở
// /admin/content, đọc từ /api/game-accounts/notices. Đóng = ẩn trong phiên.
const SHOW_DELAY_MS = 1200;

export default function CategoryNotice({ type }: { type: Kind }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const [open, setOpen] = useState(false);
  const [hide2h, setHide2h] = useState(false);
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

  // Tick "Ẩn trong 2 tiếng" thì lưu NGAY (không đợi bấm Đóng) — giống tick
  // "Không hiển thị lại" của modal promotion.
  function onHide2hChange(checked: boolean) {
    setHide2h(checked);
    try {
      if (checked) localStorage.setItem(`gz-account-notice-until-${type}`, String(Date.now() + 2 * 60 * 60 * 1000));
      else localStorage.removeItem(`gz-account-notice-until-${type}`);
    } catch { /* ignore */ }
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
    <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="account-category-notice-title" className="animate-pop-in flex max-h-[92dvh] w-full max-w-[min(92vw,450px)] flex-col overflow-hidden rounded-2xl border border-border-strong bg-surface p-2.5 shadow-modal outline-none sm:p-3">
      <div className="relative w-full shrink-0 overflow-hidden rounded-xl border border-blue-500/30 bg-gradient-to-br from-[#023E8A] via-[#0077B6] to-[#03045E] p-5 pb-6 text-white sm:p-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-100"><Info size={13} /> Thông tin danh mục</span>
        <h2 id="account-category-notice-title" className="mt-3 text-xl font-black leading-snug text-white">{notice.title}</h2>
        <button type="button" onClick={(e) => { e.stopPropagation(); close(); }} aria-label="Đóng thông báo" className="absolute right-2.5 top-2.5 z-20 grid size-8 cursor-pointer place-items-center rounded-full border border-white/25 bg-[#07112b]/75 text-white/90 shadow-lg backdrop-blur-md outline-none transition-all hover:scale-105 hover:border-white/50 hover:bg-[#07112b] hover:text-white">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-1.5 pt-3 sm:px-2">
        <p className="whitespace-pre-line break-words text-sm leading-6 text-[var(--muted)]">{notice.body}</p>
      </div>
      <div className="flex shrink-0 items-center justify-between gap-3 px-1 pt-2.5 sm:pt-3">
        <label className="group flex min-w-0 cursor-pointer select-none items-center gap-2.5 text-xs text-muted transition-colors hover:text-foreground sm:text-sm">
          <span className="relative inline-flex size-4.5 shrink-0 items-center justify-center">
            <input type="checkbox" checked={hide2h} onChange={(e) => onHide2hChange(e.target.checked)} className="peer sr-only" />
            <span className="size-4.5 rounded-md border border-border-strong bg-background transition-colors group-hover:border-primary/60 peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-focus" />
            <Check className="pointer-events-none absolute size-3 text-white opacity-0 transition-opacity peer-checked:opacity-100" strokeWidth={3} aria-hidden="true" />
          </span>
          <span className="truncate">Ẩn trong 2 tiếng</span>
        </label>
        <button type="button" onClick={close} className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-xs font-medium text-foreground outline-none transition-[background-color,color,transform] duration-150 hover:bg-button-hover active:scale-[0.98] motion-reduce:transform-none sm:text-sm">
          Đóng
        </button>
      </div>
    </div>
  </div>;
}
