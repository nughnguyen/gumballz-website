"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";

// Banner Telegram kiểu Chocode: hiện ~90 giây sau khi tải trang chủ,
// hiện lại mỗi lần tải trang trừ khi tick "Không hiển thị lại" rồi đóng.
// Link cộng đồng lấy theo đúng pattern trang /contact (env NEXT_PUBLIC_*,
// chưa cấu hình thì trỏ về /contact) — không bịa link Telegram/Facebook.
const TELEGRAM_URL = process.env.NEXT_PUBLIC_TELEGRAM_URL || "/contact";

const FEATURES = [
  { title: "Thuê API", desc: "Ổn định, tốc độ cao" },
  { title: "Tích hợp dễ dàng", desc: "RESTful, tài liệu đầy đủ" },
  { title: "Đa nền tảng", desc: "Shopee, TikTok, Lazada, Taobao" },
  { title: "Hỗ trợ kỹ thuật", desc: "Nhanh chóng, chuyên nghiệp" },
];

export default function TelegramBanner() {
  const pathname = usePathname();
  const [show, setShow] = useState(false);
  const [hideForever, setHideForever] = useState(false);

  useEffect(() => {
    if (pathname !== "/") return;
    let hidden = false;
    try { hidden = localStorage.getItem("gz-telegram-banner-hidden") === "1"; } catch { /* ignore */ }
    if (hidden) return;
    const timer = window.setTimeout(() => setShow(true), 90000);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  function close() {
    setShow(false);
    if (hideForever) {
      try { localStorage.setItem("gz-telegram-banner-hidden", "1"); } catch { /* ignore */ }
    }
  }

  if (!show) return null;
  const groupIsExternal = TELEGRAM_URL.startsWith("http");
  return (
    <div role="dialog" aria-modal="true" aria-label="Tham gia group và channel Telegram của GumballZ" className="fixed inset-0 z-[95] flex items-center justify-center p-4">
      <button type="button" aria-label="Đóng thông báo" onClick={close} className="absolute inset-0 bg-black/30" />
      <div className="pop-in relative w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_20px_25px_-5px_rgba(0,0,0,.1),0_8px_10px_-6px_rgba(0,0,0,.1)]">
        <button type="button" aria-label="Đóng thông báo" onClick={close} className="absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-lg bg-black/20 text-white transition hover:bg-black/30">
          <X size={17} />
        </button>
        <div className="bg-[linear-gradient(135deg,#1d4ed8,#06b6d4)] p-5 text-white">
          <p className="text-[11px] font-black uppercase tracking-[.18em] text-white/80">GumballZ Hub</p>
          <p className="mt-1 text-2xl font-black leading-8">GumballZ</p>
          <p className="mt-1 text-sm font-bold">Cho thuê API Shopee, TikTok, Lazada, Taobao</p>
          <p className="mt-1 text-xs leading-5 text-white/85">Hệ thống cho thuê API ổn định, tốc độ cao tại Việt Nam.</p>
        </div>
        <div className="p-5">
          <div className="grid grid-cols-2 gap-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-3">
                <p className="text-xs font-black text-[var(--foreground)]">{f.title}</p>
                <p className="mt-0.5 text-[11px] leading-4 text-[var(--muted)]">{f.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {groupIsExternal ? (
              <a href={TELEGRAM_URL} target="_blank" rel="noreferrer" className="chocode-btn justify-center !px-2 text-sm">Group</a>
            ) : (
              <Link href={TELEGRAM_URL} onClick={close} className="chocode-btn justify-center !px-2 text-sm">Group</Link>
            )}
            <Link href="/contact" onClick={close} className="chocode-btn-secondary justify-center !px-2 text-sm">Channel</Link>
            <Link href="/contact" onClick={close} className="chocode-btn-secondary justify-center !px-2 text-sm">Group FB</Link>
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-2 text-sm font-medium text-[var(--muted)]">
            <input type="checkbox" checked={hideForever} onChange={(e) => setHideForever(e.target.checked)} className="size-4 accent-[var(--primary)]" />
            Không hiển thị lại
          </label>
          <button type="button" onClick={close} className="mt-3 w-full py-1 text-center text-sm font-bold text-[var(--muted)] transition hover:text-[var(--foreground)]">Đóng lại</button>
        </div>
      </div>
    </div>
  );
}
