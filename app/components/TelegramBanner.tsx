"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, X } from "lucide-react";
import { readLang, t, useLang, type Lang } from "./language";

// Port 1:1 của SystemAnnouncementModal bên Chocode (chunk 4658, module 34658),
// chỉ đổi thương hiệu sang GumballZ. Ảnh promotion: 3 ảnh mỗi ngôn ngữ
// (/banners/promo-vi-*.webp, promo-en-*.webp, 768x1024), xoay vòng mỗi lần
// modal hiện (key GUMBALLZ_promo_idx); ảnh cũ noti_banner.webp làm fallback.
// Link cộng đồng trỏ /contact (chưa có URL Telegram/Facebook thật của
// GumballZ) — không bịa link.
// Hành vi đúng Chocode: hiện sau 1.2s, đóng thì "snooze" 120s rồi hiện lại,
// tick "Không hiển thị lại" thì ẩn hẳn cho tới khi có thông báo mới.
const HIDE_KEY = "GUMBALLZ_announcement_hide_forever";
const SNOOZE_KEY = "GUMBALLZ_announcement_snooze_until";
const VERSION = "default";
const SNOOZE_MS = 120000;
const SHOW_DELAY_MS = 1200;

// 3 ảnh promotion mỗi ngôn ngữ, xoay vòng mỗi lần modal hiện (key lưu vị trí
// kế tiếp). Ảnh cũ noti_banner.webp giữ làm fallback khi ảnh mới lỗi tải,
// rồi mới tới khối gradient (bản EN cũ).
const PROMO_IMAGES: Record<Lang, string[]> = {
  vi: ["/banners/promo-vi-1.webp", "/banners/promo-vi-2.webp", "/banners/promo-vi-3.webp"],
  en: ["/banners/promo-en-1.webp", "/banners/promo-en-2.webp", "/banners/promo-en-3.webp"],
};
const LEGACY_BANNER = "/banners/noti_banner.webp";
const PROMO_IDX_KEY = "GUMBALLZ_promo_idx";

const TELEGRAM_GROUP_URL = process.env.NEXT_PUBLIC_TELEGRAM_URL || "/contact";
const TELEGRAM_CHANNEL_URL = "/contact";
const FACEBOOK_GROUP_URL = "/contact";

function getHideForever(): string | null {
  try { return localStorage.getItem(HIDE_KEY); } catch { return null; }
}

function getSnoozeUntil(): number | null {
  try {
    const v = localStorage.getItem(SNOOZE_KEY);
    if (!v) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  } catch { return null; }
}

function TelegramIcon() {
  return (
    <svg className="size-3.5 shrink-0 sm:size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
  );
}

function MegaphoneIcon() {
  return (
    <svg className="size-3.5 shrink-0 sm:size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3 11 18-5v12L3 14v-3z" />
      <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg className="size-3.5 shrink-0 sm:size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function CommunityLink({ href, icon, small, label, gradient }: { href: string; icon: React.ReactNode; small: string; label: string; gradient: string }) {
  const inner = (
    <>
      <span className={`grid size-6 shrink-0 place-items-center rounded-lg bg-gradient-to-br ${gradient} text-white shadow-sm sm:size-7`}>{icon}</span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[9px] font-medium leading-none text-sky-200/80 max-sm:hidden">{small}</span>
        <span className="block truncate text-[11px] font-semibold leading-tight text-white sm:mt-0.5 sm:text-xs">{label}</span>
      </span>
    </>
  );
  const className = "group flex items-center gap-1.5 rounded-xl border border-sky-300/35 bg-[#07122e]/85 p-1.5 pr-2 text-white shadow-[0_8px_20px_rgba(2,6,23,0.5)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300/80 hover:bg-[#0b1b42]/95 active:translate-y-0 sm:gap-2 sm:p-1.5 sm:pr-2.5";
  if (href.startsWith("http")) {
    return <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{inner}</a>;
  }
  return <Link href={href} className={className}>{inner}</Link>;
}

export default function TelegramBanner() {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [dontShow, setDontShow] = useState(false);
  const [promoIdx, setPromoIdx] = useState(0);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) return;
    if (getHideForever() === VERSION) return;
    const now = Date.now();
    const snooze = getSnoozeUntil();
    const delay = snooze && snooze > now ? snooze - now : SHOW_DELAY_MS;
    const timer = window.setTimeout(() => {
      // Xoay vòng: lấy vị trí đã lưu, hiện ảnh đó rồi lưu vị trí kế tiếp.
      const list = PROMO_IMAGES[readLang()];
      let idx = 0;
      try {
        const raw = localStorage.getItem(PROMO_IDX_KEY);
        const n = raw === null ? 0 : parseInt(raw, 10);
        idx = Number.isFinite(n) ? ((n % list.length) + list.length) % list.length : 0;
        localStorage.setItem(PROMO_IDX_KEY, String(idx + 1));
      } catch { /* ignore */ }
      setPromoIdx(idx);
      setFailedSrc(null);
      setOpen(true);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (open) setDontShow(getHideForever() === VERSION);
  }, [open]);

  // Tick "Không hiển thị lại" thì lưu NGAY (không đợi bấm Đóng) — kể cả
  // user tick xong rồi chuyển trang/refresh thì lần sau cũng không hiện lại.
  const onDontShowChange = (checked: boolean) => {
    setDontShow(checked);
    try {
      if (checked) {
        localStorage.setItem(HIDE_KEY, VERSION);
        localStorage.removeItem(SNOOZE_KEY);
      } else {
        localStorage.removeItem(HIDE_KEY);
      }
    } catch { /* ignore */ }
  };

  const close = useCallback(() => {
    if (dontShow) {
      try { localStorage.setItem(HIDE_KEY, VERSION); } catch { /* ignore */ }
      try { localStorage.removeItem(SNOOZE_KEY); } catch { /* ignore */ }
    } else {
      try { localStorage.removeItem(HIDE_KEY); } catch { /* ignore */ }
      try { localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS)); } catch { /* ignore */ }
    }
    setOpen(false);
  }, [dontShow]);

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

  if (!open) return null;
  const title = t(lang, "chrome.telegram.title");
  // Ảnh đang hiện: promo theo ngôn ngữ + vị trí xoay; nếu promo lỗi tải thì
  // dùng ảnh cũ, nếu ảnh cũ cũng lỗi thì hiện khối gradient bên dưới.
  const promoSrc = PROMO_IMAGES[lang][promoIdx];
  const imgSrc = failedSrc === promoSrc ? LEGACY_BANNER : promoSrc;
  const imgFailedAll = failedSrc === LEGACY_BANNER;
  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className="animate-pop-in flex max-h-[92dvh] w-full max-w-[min(92vw,450px,calc((90dvh-64px)*0.75))] flex-col overflow-hidden rounded-2xl border border-border-strong bg-surface p-2.5 shadow-modal outline-none sm:p-3">
        <div className="relative w-full flex-1 overflow-hidden rounded-xl border border-blue-500/30 bg-[#06338d] shadow-md ring-1 ring-inset ring-white/20 dark:border-sky-400/30">
          {!imgFailedAll ? (
            <img key={imgSrc} src={imgSrc} alt={title} decoding="async" onError={() => setFailedSrc(imgSrc)} className="block h-full w-full select-none object-cover" />
          ) : (
            <div className="flex min-h-[340px] flex-col justify-between bg-gradient-to-br from-[#062a78] via-[#0a3ca8] to-[#04194d] p-6 pb-20 text-white">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/30 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-200">Official Community • 24/7 Support</span>
                <h3 className="mt-4 text-xl font-bold leading-snug text-white">{t(lang, "chrome.telegram.joinCommunity")}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-sky-100/85">{t(lang, "chrome.telegram.follow")}</p>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2 text-xs text-sky-100/90">
                <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2"><b className="block text-white">Instant API &amp; Vault</b><span>Auto activation 24/7</span></div>
                <div className="rounded-xl border border-white/15 bg-white/10 px-3 py-2"><b className="block text-white">Global USDT (BEP-20)</b><span>Auto on-chain top-up</span></div>
              </div>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/20" />
          <button type="button" onClick={(e) => { e.stopPropagation(); close(); }} aria-label={t(lang, "chrome.common.closeNotification")} className="absolute right-2.5 top-2.5 z-20 grid size-8 cursor-pointer place-items-center rounded-full border border-white/25 bg-[#07112b]/75 text-white/90 shadow-lg backdrop-blur-md outline-none transition-all hover:scale-105 hover:border-white/50 hover:bg-[#07112b] hover:text-white">
            <X className="size-4" aria-hidden="true" />
          </button>
          <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-[#03091f]/80 via-[#03091f]/35 to-transparent p-2 pt-8 sm:p-3 sm:pt-10">
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
              <CommunityLink href={TELEGRAM_GROUP_URL} icon={<TelegramIcon />} small="Telegram" label="Group" gradient="from-[#38bdf8] to-[#0284c7]" />
              <CommunityLink href={TELEGRAM_CHANNEL_URL} icon={<MegaphoneIcon />} small="Telegram" label="Channel" gradient="from-[#60a5fa] to-[#2563eb]" />
              <CommunityLink href={FACEBOOK_GROUP_URL} icon={<FacebookIcon />} small="Facebook" label={t(lang, "chrome.telegram.fbGroup")} gradient="from-[#3b82f6] to-[#1877F2]" />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center justify-between gap-3 px-1 pt-2.5 sm:pt-3">
          <label className="group flex min-w-0 cursor-pointer select-none items-center gap-2.5 text-xs text-muted transition-colors hover:text-foreground sm:text-sm">
            <span className="relative inline-flex size-4.5 shrink-0 items-center justify-center">
              <input type="checkbox" checked={dontShow} onChange={(e) => onDontShowChange(e.target.checked)} className="peer sr-only" />
              <span className="size-4.5 rounded-md border border-border-strong bg-background transition-colors group-hover:border-primary/60 peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-focus" />
              <Check className="pointer-events-none absolute size-3 text-white opacity-0 transition-opacity peer-checked:opacity-100" strokeWidth={3} aria-hidden="true" />
            </span>
            <span className="truncate">{t(lang, "chrome.common.dontShowAgain")}</span>
          </label>
          <button type="button" onClick={close} className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-xs font-medium text-foreground outline-none transition-[background-color,color,transform] duration-150 hover:bg-button-hover active:scale-[0.98] motion-reduce:transform-none sm:text-sm">
            {t(lang, "chrome.common.dismiss")}
          </button>
        </div>
      </div>
    </div>
  );
}
