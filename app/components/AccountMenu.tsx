"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, Globe, LogOut, Mail, Megaphone, MessageCircle, Monitor, Moon, Send, Sun, Users, UserRound, X } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { useToast } from "./Toast";
import { applyTheme, isDarkNow, readThemeMode, type ThemeMode } from "./theme";
import { setLang, t, useLang } from "./language";

const themeOptions: { mode: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { mode: "light", label: "Sáng", icon: <Sun size={14} /> },
  { mode: "dark", label: "Tối", icon: <Moon size={14} /> },
  { mode: "system", label: "Hệ thống", icon: <Monitor size={14} /> },
];

function initialOf(email: string) {
  const name = (email.split("@")[0] || "G").trim();
  return (name.charAt(0) || "G").toUpperCase();
}

export function NotificationsBell({ open, onToggle, onClose }: { open: boolean; onToggle: () => void; onClose: () => void }) {
  const lang = useLang();
  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={onToggle}
        aria-label={t(lang, "topbar.notifications")}
        aria-expanded={open}
        title={t(lang, "topbar.notifications")}
        className="grid size-10 place-items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] shadow-[var(--elevation-card)] transition hover:bg-[var(--button-hover)] active:scale-[0.98]"
      >
        <Bell size={18} />
      </button>
      {open && (
        <>
          <button type="button" aria-label="Đóng thông báo" tabIndex={-1} onClick={onClose} className="fixed inset-0 z-40 cursor-default" />
          <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[470px] max-w-[85vw] rounded-2xl bg-[var(--surface)] shadow-[var(--elevation-popover)] ring-1 ring-[var(--card-ring)]">
            <p className="border-b border-[var(--border-strong)] px-4 py-3 text-sm font-bold text-[var(--foreground)]">{t(lang, "topbar.notifications")}</p>
            <div className="flex flex-col items-center px-4 py-8 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]"><Bell size={22} /></span>
              <p className="mt-3 text-sm font-bold text-[var(--foreground)]">{t(lang, "notif.empty")}</p>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{t(lang, "notif.emptySub")}</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

const COMMUNITY_LINKS = [
  { label: "Nhóm Discord", desc: "Tham gia cộng đồng GumballZ trên Discord.", href: process.env.NEXT_PUBLIC_DISCORD_URL, icon: Users },
  { label: "Nhóm Telegram", desc: "Theo dõi và trò chuyện cùng cộng đồng trên Telegram.", href: process.env.NEXT_PUBLIC_TELEGRAM_URL, icon: Send },
  { label: "Zalo admin", desc: "Nhắn tin riêng với admin để được hỗ trợ.", href: process.env.NEXT_PUBLIC_ZALO_URL, icon: MessageCircle },
];

const NOTICE_FEATURES = [
  { title: "Sản phẩm mới", desc: "Tool, key và Coiz mới về cửa hàng." },
  { title: "Hỗ trợ nhanh", desc: "Hỏi đáp và xử lý sự cố cùng đội ngũ." },
  { title: "Ưu đãi & sự kiện", desc: "Mã giảm giá và vòng quay may mắn." },
  { title: "Cộng đồng", desc: "Trao đổi kinh nghiệm cùng người dùng khác." },
];

export function SystemNoticeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [hideAgain, setHideAgain] = useState(false);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label="Thông báo hệ thống">
      <section className="neo-card m-auto w-full max-w-[540px] bg-[var(--surface)] p-6 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
            <Megaphone size={21} />
          </span>
          <button type="button" onClick={onClose} aria-label="Đóng lại" className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] text-[var(--muted)] hover:bg-[var(--button-hover)] hover:text-[var(--foreground)]">
            <X size={18} />
          </button>
        </div>
        <h2 className="mt-4 text-xl font-black text-[var(--foreground)]">Thông báo hệ thống</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          Theo dõi các kênh cộng đồng của GumballZ để nhận tin sản phẩm mới, ưu đãi và hỗ trợ nhanh nhất.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {NOTICE_FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-[var(--border-strong)] bg-[var(--background)] p-3.5">
              <p className="text-sm font-black text-[var(--foreground)]">{f.title}</p>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{f.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-2.5">
          {COMMUNITY_LINKS.map(({ label, desc, href, icon: Icon }) => (
            href ? (
              <a key={label} href={href} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5 transition hover:border-[var(--primary)]">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><Icon size={18} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-black text-[var(--foreground)]">{label}</span>
                  <span className="block truncate text-xs text-[var(--muted)]">{desc}</span>
                </span>
              </a>
            ) : null
          ))}
          <a href="mailto:contact.gumballz@gmail.com" className="flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5 transition hover:border-[var(--primary)]">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><Mail size={18} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black text-[var(--foreground)]">Email hỗ trợ</span>
              <span className="block truncate text-xs text-[var(--muted)]">contact.gumballz@gmail.com</span>
            </span>
          </a>
        </div>
        <label className="mt-5 flex cursor-pointer items-center gap-2.5 text-sm text-[var(--foreground)]">
          <input
            type="checkbox"
            checked={hideAgain}
            onChange={(e) => {
              setHideAgain(e.target.checked);
              try { window.localStorage.setItem("gz-hide-system-notice", e.target.checked ? "1" : "0"); } catch { /* bỏ qua */ }
            }}
            className="size-4 accent-[var(--primary)]"
          />
          Không hiển thị lại
        </label>
        <button type="button" onClick={onClose} className="neo-button mt-5 w-full justify-center">Đóng lại</button>
      </section>
    </div>
  );
}

export default function AccountMenu({ email, open, onToggle, onClose, onOpenNotifications }: { email: string; open: boolean; onToggle: () => void; onClose: () => void; onOpenNotifications: () => void }) {
  const { toast } = useToast();
  const lang = useLang();
  const [mode, setMode] = useState<ThemeMode>(() => readThemeMode());
  const [dark, setDark] = useState(() => isDarkNow());
  const [noticeOpen, setNoticeOpen] = useState(false);
  const name = (email.split("@")[0] || "GumballZ").trim();

  function pickTheme(m: ThemeMode) {
    setMode(m);
    applyTheme(m);
    setDark(isDarkNow());
  }

  async function signOut() {
    await supabase.auth.signOut();
    location.assign("/");
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={onToggle}
        aria-label={t(lang, "topbar.accountMenu")}
        aria-expanded={open}
        title={email || t(lang, "nav.account")}
        className="grid size-10 place-items-center rounded-full bg-[var(--primary)] text-sm font-black text-white shadow-[var(--elevation-card)] transition hover:bg-[var(--primary-hover)] active:scale-[0.98]"
      >
        {initialOf(email)}
      </button>
      {open && (
        <>
          <button type="button" aria-label="Đóng menu tài khoản" tabIndex={-1} onClick={onClose} className="fixed inset-0 z-40 cursor-default" />
          <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[270px] max-w-[85vw] rounded-2xl bg-[var(--surface)] p-2 shadow-[var(--elevation-popover)] ring-1 ring-[var(--card-ring)]">
            <div className="flex items-center gap-3 px-3 py-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-sm font-black text-white">{initialOf(email)}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-[var(--foreground)]">{name}</span>
                <span className="block truncate text-xs text-[var(--muted)]">{email}</span>
              </span>
            </div>
            <div className="my-1 h-px bg-[var(--border-strong)]" />
            <Link href="/profile" onClick={onClose} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--foreground)] transition hover:bg-[var(--item-hover)]">
              <UserRound size={16} className="shrink-0 text-[var(--muted)]" /> {t(lang, "menu.profile")}
            </Link>
            <div className="px-3 py-2">
              <p className="flex items-center justify-between text-sm font-medium text-[var(--foreground)]">
                <span className="flex items-center gap-2.5">{dark ? <Moon size={16} className="text-[var(--muted)]" /> : <Sun size={16} className="text-[var(--muted)]" />} {t(lang, "menu.theme")}</span>
                <span className="text-xs font-bold text-[var(--muted)]">{mode === "light" ? t(lang, "menu.light") : mode === "dark" ? t(lang, "menu.dark") : t(lang, "menu.system")}</span>
              </p>
              <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl bg-[var(--secondary)] p-1" role="group" aria-label="Chọn giao diện">
                {themeOptions.map((o) => (
                  <button key={o.mode} type="button" aria-pressed={mode === o.mode} onClick={() => pickTheme(o.mode)} className={`inline-flex items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-xs font-bold transition ${mode === o.mode ? "bg-[var(--surface)] text-[var(--foreground)] shadow-[var(--elevation-card)]" : "text-[var(--muted)] hover:text-[var(--foreground)]"}`}>
                    {o.icon}{t(lang, o.mode === "light" ? "menu.light" : o.mode === "dark" ? "menu.dark" : "menu.system")}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => { const next = lang === "vi" ? "en" : "vi"; setLang(next); onClose(); toast(next === "en" ? "English UI is on the way" : "Đã chuyển sang Tiếng Việt", { kind: "info", message: next === "en" ? "Topbar and sidebar are now in English. Full English UI is coming soon — prices stay in VND." : "Giao diện đã chuyển sang Tiếng Việt." }); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--foreground)] transition hover:bg-[var(--item-hover)]">
              <Globe size={16} className="shrink-0 text-[var(--muted)]" /> {t(lang, "menu.language")} — {lang === "vi" ? "Tiếng Việt" : "English"}
            </button>
            <button type="button" onClick={() => { onClose(); setNoticeOpen(true); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--foreground)] transition hover:bg-[var(--item-hover)]">
              <Bell size={16} className="shrink-0 text-[var(--muted)]" /> {t(lang, "menu.systemNotifications")}
            </button>
            <div className="my-1 h-px bg-[var(--border-strong)]" />
            <button type="button" onClick={() => void signOut()} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--danger)] transition hover:bg-[var(--danger-bg)]">
              <LogOut size={16} className="shrink-0" /> {t(lang, "menu.logout")}
            </button>
          </div>
        </>
      )}
      <SystemNoticeDialog open={noticeOpen} onClose={() => setNoticeOpen(false)} />
    </div>
  );
}
