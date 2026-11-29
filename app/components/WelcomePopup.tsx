"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, MessageCircle, X } from "lucide-react";

// Chocode-style first-load promo card — GumballZ content only, dismissible, once per session.
export default function WelcomePopup() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let dismissed = false;
    try { dismissed = sessionStorage.getItem("gz-welcome-dismissed") === "1"; } catch { /* ignore */ }
    if (dismissed) return;
    const timer = window.setTimeout(() => setShow(true), 900);
    return () => window.clearTimeout(timer);
  }, []);

  function dismiss() {
    setShow(false);
    try { sessionStorage.setItem("gz-welcome-dismissed", "1"); } catch { /* ignore */ }
  }

  if (!show) return null;
  return (
    <div role="dialog" aria-label="Hỗ trợ GumballZ" className="pop-in fixed bottom-24 left-4 z-[90] w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-[var(--surface)] p-5 shadow-[var(--elevation-popover)] ring-1 ring-[var(--card-ring)] sm:bottom-6 sm:left-6">
      <button type="button" aria-label="Đóng" onClick={dismiss} className="absolute right-3 top-3 grid size-8 place-items-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]">
        <X size={17} />
      </button>
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><MessageCircle size={21} /></span>
        <div className="pr-5">
          <p className="text-sm font-black text-[var(--foreground)]">Cần hỗ trợ khi mua hàng?</p>
          <p className="mt-1 text-xs leading-5 text-[var(--muted)]">Nhắn kèm mã đơn để được hỗ trợ nhanh. Tài liệu hướng dẫn có sẵn cho từng sản phẩm.</p>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Link href="/contact" onClick={dismiss} className="chocode-btn flex-1 !py-2.5 text-sm">Liên hệ hỗ trợ</Link>
        <a href="mailto:contact.gumballz@gmail.com" className="chocode-btn-secondary flex-1 !py-2.5 text-sm"><Mail size={15} /> Email</a>
      </div>
    </div>
  );
}
