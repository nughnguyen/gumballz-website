"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useSession } from "./useSession";
import { t, useLang } from "./language";

// Modal chào mừng kiểu Chocode: hiện sau ~3 phút duyệt site, 1 lần/phiên,
// chỉ khi chưa đăng nhập. Nội dung theo đúng mẫu Chocode, đổi tên thương hiệu.
export default function WelcomeModal() {
  const { loggedIn } = useSession();
  const lang = useLang();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (loggedIn) return;
    let dismissed = false;
    try { dismissed = sessionStorage.getItem("gz-welcome-modal-shown") === "1"; } catch { /* ignore */ }
    if (dismissed) return;
    const timer = window.setTimeout(() => setShow(true), 180000);
    return () => window.clearTimeout(timer);
  }, [loggedIn]);

  function dismiss() {
    setShow(false);
    try { sessionStorage.setItem("gz-welcome-modal-shown", "1"); } catch { /* ignore */ }
  }

  if (!show) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={t(lang, "chrome.welcome.announcement")} className="fixed inset-0 z-[96] flex items-center justify-center p-4">
      <button type="button" aria-label={t(lang, "chrome.common.close")} onClick={dismiss} className="absolute inset-0 bg-black/30" />
      <div className="pop-in relative w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 text-center shadow-[0_20px_25px_-5px_rgba(0,0,0,.1),0_8px_10px_-6px_rgba(0,0,0,.1)]">
        <button type="button" aria-label={t(lang, "chrome.common.dismiss")} onClick={dismiss} className="absolute right-3 top-3 grid size-8 place-items-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]">
          <X size={17} />
        </button>
        <p className="text-lg font-black leading-7 text-[var(--foreground)]">{t(lang, "chrome.welcome.title")}</p>
        <p className="mt-3 text-sm leading-6 text-[var(--foreground)]/80">
          {t(lang, "chrome.welcome.subtitle")}
        </p>
        <ul className="mt-4 space-y-2 text-left text-sm leading-6 text-[var(--foreground)]/80">
          <li>💡 <b className="text-[var(--foreground)]">{t(lang, "chrome.welcome.sellerLabel")}</b> {t(lang, "chrome.welcome.sellerText")}</li>
          <li>🎁 <b className="text-[var(--foreground)]">{t(lang, "chrome.welcome.rewardLabel")}</b> {t(lang, "chrome.welcome.rewardText")}</li>
          <li>🔑 <b className="text-[var(--foreground)]">{t(lang, "chrome.welcome.payLabel")}</b> {t(lang, "chrome.welcome.payText")}</li>
        </ul>
        <div className="mt-6 flex flex-col gap-2">
          <Link href="/store" onClick={dismiss} className="chocode-btn w-full justify-center">{t(lang, "chrome.welcome.explore")}</Link>
          <Link href="/register" onClick={dismiss} className="chocode-btn-secondary w-full justify-center">{t(lang, "chrome.loginGate.registerAccount")}</Link>
          <button type="button" onClick={dismiss} className="py-1 text-sm font-bold text-[var(--muted)] transition hover:text-[var(--foreground)]">{t(lang, "chrome.common.dismiss")}</button>
        </div>
      </div>
    </div>
  );
}
