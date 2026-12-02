"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, Globe, LogOut, Mail, Megaphone, MessageCircle, Monitor, Moon, Send, Sun, Users, UserRound, X } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { useToast } from "./Toast";
import { applyTheme, readThemeMode, type ThemeMode } from "./theme";
import { setLang, t, useLang } from "./language";

function initialOf(email: string) {
  const name = (email.split("@")[0] || "G").trim();
  return (name.charAt(0) || "G").toUpperCase();
}

// Email hiển thị không gãy ở dấu @ — giống helper trong chunk gốc.
function EmailLine({ email }: { email: string }) {
  const at = email.lastIndexOf("@");
  if (at < 0) return <span className="block truncate">{email}</span>;
  return (
    <span className="flex min-w-0">
      <span className="truncate">{email.slice(0, at)}</span>
      <span className="shrink-0">{email.slice(at)}</span>
    </span>
  );
}

// Chuông thông báo: lấy danh sách từ GET /api/notifications (bảng
// notifications), poll mỗi 20 giây. Có thông báo mới (số chưa đọc tăng)
// thì chuông rung + hiện badge số lượng chưa đọc. Bấm vào 1 thông báo thì
// đánh dấu đã đọc rồi mở link đi kèm (vd /history); nút "Đánh dấu đã đọc
// tất cả" đánh dấu hết. Chưa đăng nhập thì không gọi API, chỉ hiện trống.
type BellNotification = {
  id: string;
  title: string;
  body: string;
  kind: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
};

const BELL_POLL_MS = 20000;

function bellTime(value: string, lang: string) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(lang === "vi" ? "vi-VN" : "en-US", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function NotificationsBell({ open, onToggle, onClose }: { open: boolean; onToggle: () => void; onClose: () => void }) {
  const lang = useLang();
  const [items, setItems] = useState<BellNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [shaking, setShaking] = useState(false);
  const prevUnreadRef = useRef(0);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;
      const response = await fetch("/api/notifications", { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) return;
      const nextUnread = Number(result.unread) || 0;
      const nextItems = Array.isArray(result.items) ? (result.items as BellNotification[]) : [];
      // Số chưa đọc tăng = có thông báo mới đến -> rung chuông.
      if (nextUnread > prevUnreadRef.current) {
        setShaking(true);
        if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = setTimeout(() => setShaking(false), 1200);
      }
      prevUnreadRef.current = nextUnread;
      setUnread(nextUnread);
      setItems(nextItems);
    } catch { /* chuông lỗi thì im lặng, không gãy topbar */ }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => { void load(); }, BELL_POLL_MS);
    return () => {
      clearInterval(timer);
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
    };
  }, [load]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  const markRead = useCallback(async (id?: string, all?: boolean) => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;
      const response = await fetch("/api/notifications/read", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(all ? { all: true } : { id }),
      });
      if (!response.ok) return;
      if (all) {
        prevUnreadRef.current = 0;
        setUnread(0);
        setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      } else if (id) {
        setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
        setUnread((prev) => {
          const next = Math.max(0, prev - 1);
          prevUnreadRef.current = next;
          return next;
        });
      }
    } catch { /* im lặng */ }
  }, []);

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={onToggle}
        aria-label={unread > 0 ? `${t(lang, "topbar.notifications")} (${unread})` : t(lang, "topbar.notifications")}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="header-notifications"
        title={t(lang, "topbar.notifications")}
        className={`relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl text-foreground/70 outline-none transition-colors hover:bg-[var(--item-hover)] hover:text-foreground ${open ? "bg-[var(--item-hover)] text-foreground" : ""}`}
      >
        <span className={shaking ? "bell-shake inline-flex" : "inline-flex"}>
          <Bell size={20} />
        </span>
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--danger)] px-1 text-[11px] font-bold tabular-nums text-white">
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <>
          <button type="button" aria-label={t(lang, "chrome.account.closeNotifications")} tabIndex={-1} onClick={onClose} className="fixed inset-0 z-40 cursor-default" />
          <section id="header-notifications" aria-label={t(lang, "topbar.notifications")} className="fixed inset-x-3 top-[68px] z-40 animate-pop-in overflow-hidden rounded-2xl border border-border-strong bg-surface shadow-[var(--elevation-popover)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96">
            <div className="flex h-12 items-center justify-between gap-3 border-b border-border-strong px-4">
              <h2 className="text-sm font-semibold text-foreground">{t(lang, "topbar.notifications")}</h2>
              {unread > 0 && (
                <button type="button" onClick={() => void markRead(undefined, true)} className="shrink-0 text-xs font-semibold text-primary hover:underline">
                  {t(lang, "notif.markAllRead")}
                </button>
              )}
            </div>
            {items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted">{t(lang, "notif.empty")}</p>
            ) : (
              <ul className="max-h-[60vh] overflow-y-auto">
                {items.map((n) => {
                  const content = (
                    <>
                      <span className="flex items-start gap-2.5">
                        <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.is_read ? "bg-border-strong" : "bg-primary"}`} />
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-sm ${n.is_read ? "font-medium text-foreground/80" : "font-bold text-foreground"}`}>{n.title || t(lang, "topbar.notifications")}</span>
                          <span className="mt-0.5 block text-sm leading-5 text-muted">{n.body}</span>
                          <span className="mt-1 block text-xs tabular-nums text-muted">{bellTime(n.created_at, lang)}</span>
                        </span>
                      </span>
                    </>
                  );
                  return (
                    <li key={n.id} className="border-b border-border-strong last:border-b-0">
                      {n.link ? (
                        <Link href={n.link} onClick={() => { if (!n.is_read) void markRead(n.id); onClose(); }} className="block px-4 py-3 outline-none transition-colors hover:bg-[var(--item-hover)]">
                          {content}
                        </Link>
                      ) : (
                        <button type="button" onClick={() => { if (!n.is_read) void markRead(n.id); }} className="block w-full px-4 py-3 text-left outline-none transition-colors hover:bg-[var(--item-hover)]">
                          {content}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

const COMMUNITY_LINKS = [
  { labelKey: "chrome.account.discord", descKey: "chrome.account.discordDesc", href: process.env.NEXT_PUBLIC_DISCORD_URL, icon: Users },
  { labelKey: "chrome.account.telegram", descKey: "chrome.account.telegramDesc", href: process.env.NEXT_PUBLIC_TELEGRAM_URL, icon: Send },
  { labelKey: "chrome.account.zalo", descKey: "chrome.account.zaloDesc", href: process.env.NEXT_PUBLIC_ZALO_URL, icon: MessageCircle },
];

const NOTICE_FEATURES = [
  { titleKey: "chrome.account.noticeNew", descKey: "chrome.account.noticeNewDesc" },
  { titleKey: "chrome.account.noticeSupport", descKey: "chrome.account.noticeSupportDesc" },
  { titleKey: "chrome.account.noticeDeals", descKey: "chrome.account.noticeDealsDesc" },
  { titleKey: "chrome.account.noticeCommunity", descKey: "chrome.account.noticeCommunityDesc" },
];

export function SystemNoticeDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [hideAgain, setHideAgain] = useState(false);
  const lang = useLang();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={t(lang, "menu.systemNotifications")}>
      <section className="neo-card m-auto w-full max-w-[540px] bg-[var(--surface)] p-6 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
            <Megaphone size={21} />
          </span>
          <button type="button" onClick={onClose} aria-label={t(lang, "chrome.common.dismiss")} className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] text-[var(--muted)] hover:bg-[var(--button-hover)] hover:text-[var(--foreground)]">
            <X size={18} />
          </button>
        </div>
        <h2 className="mt-4 text-xl font-black text-[var(--foreground)]">{t(lang, "menu.systemNotifications")}</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          {t(lang, "chrome.account.noticeDesc")}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {NOTICE_FEATURES.map((f) => (
            <div key={f.titleKey} className="rounded-2xl border border-[var(--border-strong)] bg-[var(--background)] p-3.5">
              <p className="text-sm font-black text-[var(--foreground)]">{t(lang, f.titleKey)}</p>
              <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{t(lang, f.descKey)}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-2.5">
          {COMMUNITY_LINKS.map(({ labelKey, descKey, href, icon: Icon }) => (
            href ? (
              <a key={labelKey} href={href} target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5 transition hover:border-[var(--primary)]">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><Icon size={18} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-black text-[var(--foreground)]">{t(lang, labelKey)}</span>
                  <span className="block truncate text-xs text-[var(--muted)]">{t(lang, descKey)}</span>
                </span>
              </a>
            ) : null
          ))}
          <a href="mailto:contact.gumballz@gmail.com" className="flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5 transition hover:border-[var(--primary)]">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><Mail size={18} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-black text-[var(--foreground)]">{t(lang, "chrome.account.supportEmail")}</span>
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
          {t(lang, "chrome.common.dontShowAgain")}
        </label>
        <button type="button" onClick={onClose} className="neo-button mt-5 w-full justify-center">{t(lang, "chrome.common.dismiss")}</button>
      </section>
    </div>
  );
}

// Hàng trong menu tài khoản theo chunk gốc: h-10, gap-2.5, px-3, rounded-xl,
// text-sm, text-foreground/80, icon size-4, hover bg-item-hover.
const menuRow =
  "flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-left text-sm text-foreground/80 outline-none transition-colors hover:bg-[var(--item-hover)] hover:text-foreground";

const themeOrder: ThemeMode[] = ["light", "dark", "system"];

export default function AccountMenu({ email, open, onToggle, onClose, onOpenNotifications }: { email: string; open: boolean; onToggle: () => void; onClose: () => void; onOpenNotifications: () => void }) {
  const { toast } = useToast();
  const lang = useLang();
  const [mode, setMode] = useState<ThemeMode>(() => readThemeMode());
  const [loggingOut, setLoggingOut] = useState(false);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [displayName, setDisplayName] = useState("");

  // Avatar + tên hiển thị lấy từ hồ sơ thật (user_metadata.avatar_url /
  // display_name); chưa có thì dùng chữ cái đầu của email như trước.
  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!active || !data.user) return;
      const meta = (data.user.user_metadata || {}) as Record<string, unknown>;
      if (typeof meta.avatar_url === "string" && meta.avatar_url) setAvatarUrl(meta.avatar_url);
      if (typeof meta.display_name === "string" && meta.display_name.trim()) setDisplayName(meta.display_name.trim());
      else if (typeof meta.full_name === "string" && meta.full_name.trim()) setDisplayName(meta.full_name.trim());
    })();
    return () => { active = false; };
  }, []);

  // Đồng bộ nhãn giao diện với chế độ hiện tại mỗi lần mở menu: theme có thể đã
  // đổi từ nút theme trên Topbar/Sidebar trong lúc menu đóng, nhãn cũ sẽ lệch
  // (quan sát thật: menu hiển thị "Giao diện Sáng" đúng chế độ hiện tại).
  useEffect(() => {
    if (open) setMode(readThemeMode());
  }, [open]);
  const name = (email.split("@")[0] || "GumballZ").trim();

  function pickTheme(m: ThemeMode) {
    setMode(m);
    applyTheme(m);
  }

  // Gốc chỉ có Sáng/Tối (toggle 2 nấc). GumballZ giữ thêm chế độ Hệ thống
  // nên hàng này xoay vòng Sáng → Tối → Hệ thống, vẫn một hàng như gốc.
  function cycleTheme() {
    pickTheme(themeOrder[(themeOrder.indexOf(mode) + 1) % themeOrder.length]);
  }

  async function signOut() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await supabase.auth.signOut();
      location.assign("/");
    } catch (e) {
      console.error("Logout failed:", e);
      setLoggingOut(false);
    }
  }

  return (
    <div className="relative shrink-0">
      {/* Avatar trong nút size-8 (sm) đặt trong nút tròn size-10 — giống gốc. */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={t(lang, "topbar.accountMenu")}
        aria-expanded={open}
        aria-haspopup="true"
        aria-controls="header-account-menu"
        title={email || t(lang, "nav.account")}
        className={`ml-1 grid size-10 cursor-pointer place-items-center rounded-full outline-none transition-shadow hover:ring-2 hover:ring-foreground/10 ${open ? "ring-2 ring-foreground/10" : ""}`}
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt="" className="size-8 rounded-full object-cover" />
        ) : (
          <span className="grid size-8 place-items-center rounded-full bg-primary text-xs font-semibold text-white">{initialOf(email)}</span>
        )}
      </button>
      {open && (
        <>
          <button type="button" aria-label={t(lang, "chrome.account.closeMenu")} tabIndex={-1} onClick={onClose} className="fixed inset-0 z-40 cursor-default" />
          <div id="header-account-menu" className="absolute right-0 top-12 z-40 w-64 animate-pop-in rounded-2xl border border-border-strong bg-surface p-1 shadow-[var(--elevation-popover)]">
            <div className="px-3 py-2">
              <p className="truncate text-sm font-medium text-foreground">{displayName || name}</p>
              {email && (
                <p className="text-xs text-muted">
                  <EmailLine email={email} />
                </p>
              )}
            </div>
            <div className="my-1 h-px bg-border-strong" />
            <div className="flex flex-col gap-1">
              <Link href="/profile" onClick={onClose} className={menuRow}>
                <UserRound size={16} className="shrink-0" /> {t(lang, "menu.profile")}
              </Link>
              <button type="button" onClick={cycleTheme} className={menuRow}>
                {mode === "light" ? <Sun size={16} className="shrink-0" /> : mode === "dark" ? <Moon size={16} className="shrink-0" /> : <Monitor size={16} className="shrink-0" />}
                <span className="min-w-0 flex-1 truncate">{t(lang, "menu.theme")}</span>
                <span className="shrink-0 text-xs text-muted">{mode === "light" ? t(lang, "menu.light") : mode === "dark" ? t(lang, "menu.dark") : t(lang, "menu.system")}</span>
              </button>
              <button type="button" onClick={() => { const next = lang === "vi" ? "en" : "vi"; setLang(next); onClose(); toast(t(next, "chrome.topbar.langSwitchedTitle"), { kind: "info", message: t(next, "chrome.topbar.langSwitchedMsg") }); }} className={menuRow}>
                <Globe size={16} className="shrink-0" />
                <span className="min-w-0 flex-1 truncate">{t(lang, "menu.language")}</span>
                <span className="shrink-0 text-xs text-muted">{lang === "vi" ? "Tiếng Việt" : "English"}</span>
              </button>
              <button type="button" onClick={() => { onClose(); setNoticeOpen(true); }} className={menuRow}>
                <Megaphone size={16} className="shrink-0" /> {t(lang, "menu.systemNotifications")}
              </button>
            </div>
            <div className="my-1 h-px bg-border-strong" />
            <button type="button" onClick={() => void signOut()} disabled={loggingOut} className={`${menuRow} hover:bg-[var(--danger-bg)] hover:text-danger disabled:pointer-events-none disabled:opacity-50`}>
              <LogOut size={16} className="shrink-0" /> {t(lang, "menu.logout")}
            </button>
          </div>
        </>
      )}
      <SystemNoticeDialog open={noticeOpen} onClose={() => setNoticeOpen(false)} />
    </div>
  );
}
