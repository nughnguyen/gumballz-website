"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronRight, Globe, Menu, Plus, UserRound } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import AccountMenu, { NotificationsBell } from "./AccountMenu";
import { useSession } from "./useSession";
import { useToast } from "./Toast";
import { setLang, t, useLang } from "./language";

const crumbs: Record<string, string> = {
  "/": "Trang chủ",
  "/store": "Cửa hàng",
  "/keys": "Key",
  "/docs": "Tài liệu",
  "/account": "Tài khoản",
  "/profile": "Hồ sơ",
  "/orders": "Đơn dịch vụ",
  "/orders/new": "Đặt dịch vụ",
  "/history": "Lịch sử mua",
  "/login": "Đăng nhập",
  "/register": "Đăng ký",
  "/contact": "Liên hệ",
  "/lucky-wheel": "Vòng quay may mắn",
  "/payment": "Thanh toán",
  "/downloads": "Tải xuống",
  "/privacy": "Chính sách bảo mật",
  "/terms": "Điều khoản dịch vụ",
  "/tools": "Thư viện Tool",
  "/roblox": "Roblox",
  "/minecraft": "Minecraft",
  "/courses": "Khoá học",
  "/rent-api": "Thuê API",
  "/forum": "Diễn đàn",
  "/messages": "Tin nhắn",
  "/assistant": "Trợ lý AI",
  "/my-shop": "Gian hàng của tôi",
};

function currentLabel(pathname: string) {
  if (crumbs[pathname]) return crumbs[pathname];
  if (pathname.startsWith("/store")) return "Cửa hàng";
  if (pathname.startsWith("/keys")) return "Key";
  if (pathname.startsWith("/docs")) return "Tài liệu";
  if (pathname.startsWith("/account")) return "Tài khoản";
  return "GumballZ Hub";
}

export default function Topbar({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname();
  const { account, email, loggedIn } = useSession();
  const { toast } = useToast();
  const lang = useLang();
  const label = currentLabel(pathname);
  const isHome = pathname === "/";
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-strong)] bg-[var(--background)]/85 backdrop-blur-md">
      <div className="flex h-16 items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <button type="button" aria-label={t(lang, "topbar.openMenu")} onClick={onMenu} className="grid size-10 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] shadow-[var(--elevation-card)] transition hover:bg-[var(--button-hover)] active:scale-[0.98] lg:hidden">
          <Menu size={19} />
        </button>
        {/* Breadcrumb: full on desktop, short page name on mobile (never a single truncated letter) */}
        <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex">
          <Link href="/" className="shrink-0 font-medium text-[var(--muted)] transition-colors hover:text-[var(--primary)]">Trang chủ</Link>
          {!isHome && (
            <>
              <ChevronRight size={15} className="shrink-0 text-[var(--muted)]" />
              <span className="truncate font-bold text-[var(--foreground)]">{label}</span>
            </>
          )}
        </nav>
        <span className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--foreground)] sm:hidden">{label}</span>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Link href="/orders/new" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 text-sm font-bold text-white shadow-[var(--elevation-card)] transition hover:bg-[var(--primary-hover)] active:scale-[0.98] sm:px-4">
            <Plus size={17} strokeWidth={2.6} />
            <span>{t(lang, "topbar.order")}</span>
          </Link>
          {loggedIn && (
            <NotificationsBell open={bellOpen} onToggle={() => { setBellOpen((v) => !v); setMenuOpen(false); }} onClose={() => setBellOpen(false)} />
          )}
          {!loggedIn && <ThemeToggle />}
          <button
            type="button"
            onClick={() => {
              const next = lang === "vi" ? "en" : "vi";
              setLang(next);
              toast(next === "en" ? "English UI is on the way" : "Đã chuyển sang Tiếng Việt", { kind: "info", message: next === "en" ? "Topbar and sidebar are now in English. Full English UI is coming soon — prices stay in VND." : "Giao diện đã chuyển sang Tiếng Việt." });
            }}
            aria-label={lang === "vi" ? "Chuyển sang English" : "Switch to Vietnamese"}
            title={lang === "vi" ? "Tiếng Việt — bấm để chuyển sang English" : "English — click to switch to Vietnamese"}
            className="hidden h-10 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm font-bold text-[var(--foreground)] shadow-[var(--elevation-card)] transition hover:bg-[var(--button-hover)] active:scale-[0.98] sm:inline-flex"
          >
            <Globe size={16} /> {lang.toUpperCase()}
          </button>
          {loggedIn ? (
            <AccountMenu email={email} open={menuOpen} onToggle={() => { setMenuOpen((v) => !v); setBellOpen(false); }} onClose={() => setMenuOpen(false)} onOpenNotifications={() => setBellOpen(true)} />
          ) : (
            <Link href={account} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-sm font-bold text-[var(--foreground)] shadow-[var(--elevation-card)] transition hover:bg-[var(--button-hover)] active:scale-[0.98] sm:px-4">
              <UserRound size={16} />
              <span className="hidden md:inline">{t(lang, "topbar.login")}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
