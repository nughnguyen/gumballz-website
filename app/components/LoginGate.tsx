"use client";

import Link from "next/link";
import { Check, LogIn, UserPlus, type LucideIcon } from "lucide-react";
import { t, useLang } from "./language";

export type LoginGateProps = {
  /** Icon minh họa cho trang (vd Wallet, Package, MessageCircle). */
  icon: LucideIcon;
  /** Tiêu đề của màn hình bắt đăng nhập. */
  title: string;
  /** Mô tả ngắn — giữ đúng ý nghĩa của trang. */
  description: string;
  /** Trang đích sau khi đăng nhập, vd "/account" — dùng cho ?next=. */
  next: string;
  /** Lợi ích thật khi đăng nhập ở trang này (chỉ hiện ở variant "page"). */
  benefits?: string[];
  /** "page": thẻ lớn giữa trang. "inline": thanh ngang gọn cho footer chat. */
  variant?: "page" | "inline";
  /** inline xếp dọc luôn (dùng trong bảng chat nổi hẹp) thay vì ngang từ sm trở lên. */
  stacked?: boolean;
};

/**
 * Màn hình bắt đăng nhập dùng chung, kiểu Chocode: thẻ bo rounded-2xl,
 * border mỏng var(--border-strong), nền var(--surface), shadow mềm
 * --elevation-card, art gradient + sao/sao băng, 2 CTA Đăng nhập / Đăng ký.
 * Giữ nguyên ?next= redirect sang /login và /register.
 */
export default function LoginGate({ icon: Icon, title, description, next, benefits, variant = "page", stacked = false }: LoginGateProps) {
  const lang = useLang();
  const loginHref = `/login?next=${encodeURIComponent(next)}`;
  const registerHref = `/register?next=${encodeURIComponent(next)}`;

  if (variant === "inline") {
    return (
      <div className={`flex flex-col gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 shadow-[var(--elevation-card)] ${stacked ? "" : "sm:flex-row sm:items-center sm:gap-4"}`}>
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#2563eb] to-[#7c3aed] text-white shadow-[var(--elevation-card)]">
          <Icon size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-black text-[var(--foreground)]">{title}</p>
          <p className="mt-0.5 text-xs leading-5 text-[var(--muted)]">{description}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Link href={loginHref} className="chocode-btn fx-press">
            <LogIn size={15} /> {t(lang, "chrome.loginGate.login")}
          </Link>
          <Link href={registerHref} className="chocode-btn-secondary fx-press">
            <UserPlus size={15} /> {t(lang, "chrome.loginGate.register")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <section aria-label={t(lang, "chrome.loginGate.needLogin")} className="hero-slide-in mx-auto w-full max-w-xl">
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)]">
        {/* Art đầu thẻ: nền trời sao + sao băng, icon gradient nổi giữa. */}
        <div className="night-sky fx-bg-stars relative flex flex-col items-center px-6 pb-10 pt-9 text-center">
          <span aria-hidden className="meteor" style={{ right: "20%" }} />
          <span aria-hidden className="meteor" style={{ right: "55%", animationDelay: "2.2s" }} />
          <span aria-hidden className="fx-star" style={{ top: "22%", right: "16%", fontSize: 13, animationDelay: ".5s" }} />
          <span aria-hidden className="fx-star" style={{ top: "58%", left: "14%", fontSize: 9, animationDelay: "1.3s" }} />
          <span className="grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#7c3aed] text-white shadow-[var(--elevation-card-hover)] ring-1 ring-white/30">
            <Icon size={30} />
          </span>
          <span className="mt-4 rounded-full bg-[var(--surface)] px-3 py-1 text-[11px] font-black uppercase tracking-widest text-[var(--muted)] ring-1 ring-[var(--border-strong)]">
            {t(lang, "chrome.loginGate.needLogin")}
          </span>
        </div>
        <div className="px-6 pb-7 pt-6 text-center sm:px-8">
          <h2 className="text-xl font-black text-[var(--foreground)]">{title}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">{description}</p>
          {benefits && benefits.length > 0 && (
            <ul className="mx-auto mt-5 grid max-w-md gap-2 text-left">
              {benefits.map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm font-medium text-[var(--foreground)]">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-[var(--primary-light)] text-[var(--primary)]">
                    <Check size={12} strokeWidth={3} />
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Link href={loginHref} className="chocode-btn fx-press fx-shine justify-center">
              <LogIn size={16} /> {t(lang, "chrome.loginGate.loginNow")}
            </Link>
            <Link href={registerHref} className="chocode-btn-secondary fx-press justify-center">
              <UserPlus size={16} /> {t(lang, "chrome.loginGate.registerAccount")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
