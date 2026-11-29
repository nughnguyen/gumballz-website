"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRight, Menu, Moon, Plus, Sun } from "lucide-react";
import AccountMenu, { NotificationsBell } from "./AccountMenu";
import { useSession } from "./useSession";
import { useToast } from "./Toast";
import { setLang, t, useLang } from "./language";
import { applyTheme, isDarkNow } from "./theme";

const crumbs: Record<string, string> = {
  "/": "Trang chủ",
  "/store": "Cửa hàng",
  "/keys": "Key",
  "/docs": "Tài liệu API",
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
  if (pathname.startsWith("/docs")) return "Tài liệu API";
  if (pathname.startsWith("/account")) return "Tài khoản";
  return "GumballZ Hub";
}

// Nút icon trên topbar theo chunk gốc: size-10, rounded-xl, chữ foreground/70,
// không viền, không nền, không bóng; hover chỉ đổi nền item-hover.
const iconBtn =
  "relative grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl text-foreground/70 outline-none transition-colors hover:bg-[var(--item-hover)] hover:text-foreground";

export default function Topbar({ onMenu }: { onMenu: () => void }) {
  const pathname = usePathname();
  const { account, email, loggedIn } = useSession();
  const { toast } = useToast();
  const lang = useLang();
  const label = currentLabel(pathname);
  const isHome = pathname === "/";
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [dark, setDark] = useState(() => isDarkNow());

  // Đồng bộ icon khi theme đổi từ nơi khác (vd: mục Giao diện trong
  // AccountMenu) — applyTheme phát sự kiện gz-theme-change.
  useEffect(() => {
    const sync = () => setDark(isDarkNow());
    window.addEventListener("gz-theme-change", sync);
    return () => window.removeEventListener("gz-theme-change", sync);
  }, []);

  // Breadcrumb theo chunk gốc: mục đầu "Trang chủ" + mục hiện tại;
  // mục không phải cuối ẩn trên mobile, mục cuối text-base font-semibold.
  const items = isHome
    ? [{ label: "Trang chủ", href: "/" }]
    : [
        { label: "Trang chủ", href: "/" },
        { label, href: pathname },
      ];

  function toggleLang() {
    const next = lang === "vi" ? "en" : "vi";
    setLang(next);
    toast(next === "en" ? "English UI is on the way" : "Đã chuyển sang Tiếng Việt", { kind: "info", message: next === "en" ? "Topbar and sidebar are now in English. Full English UI is coming soon — prices stay in VND." : "Giao diện đã chuyển sang Tiếng Việt." });
  }

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    applyTheme(next ? "dark" : "light");
  }

  return (
    // Header fixed, h-16, border-border, bg-surface, lg:left-64 — đúng chunk gốc.
    // (Không sticky, không backdrop-blur, không viền border-strong.)
    <header role="banner" className="fixed left-0 right-0 top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-surface px-4 sm:px-6 lg:left-64">
      <button type="button" aria-label={t(lang, "topbar.openMenu")} onClick={onMenu} className={`${iconBtn} -ml-2 lg:hidden`}>
        <Menu size={20} />
      </button>
      <div className="flex min-w-0 flex-1 items-center">
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center overflow-hidden">
          <ol className="flex min-w-0 items-center">
            {items.map((item, i) => {
              const last = i === items.length - 1;
              return (
                <li key={item.href} className={last ? "flex min-w-0 items-center" : "hidden min-w-0 items-center sm:flex"}>
                  {i > 0 && <ChevronRight aria-hidden="true" className="mx-1 hidden h-3.5 w-3.5 shrink-0 text-muted sm:block" />}
                  {item.href && !last ? (
                    <Link href={item.href} className="max-w-[100px] shrink-0 truncate text-sm font-medium text-muted transition-colors hover:text-foreground sm:max-w-[160px]">
                      {item.label}
                    </Link>
                  ) : (
                    <span aria-current={last ? "page" : undefined} className="min-w-0 truncate text-base font-semibold text-foreground sm:max-w-[260px]">
                      {item.label}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Link
          href="/orders/new"
          aria-label={t(lang, "topbar.order")}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-colors hover:bg-primary-hover max-sm:w-10 max-sm:px-0"
        >
          <Plus size={16} className="shrink-0" />
          <span className="max-sm:hidden">{t(lang, "topbar.order")}</span>
        </Link>
        {loggedIn && (
          <NotificationsBell open={bellOpen} onToggle={() => { setBellOpen((v) => !v); setMenuOpen(false); }} onClose={() => setBellOpen(false)} />
        )}
        {/* Nút theme kiểu gốc (icon mặt trời/trăng size-5, không viền) — hiện
            cả khi đã đăng nhập lẫn chưa (trước đây chỉ hiện khi chưa đăng nhập,
            lúc đăng nhập phải mở menu tài khoản mới đổi được). */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
          title={t(lang, "menu.theme")}
          className={`${iconBtn} max-sm:hidden`}
        >
          {dark ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        {/* Công tắc ngôn ngữ: bấm là đổi thẳng VI↔EN, chỉ hiện mã ngôn ngữ hiện tại — giống gốc. */}
        <button
          type="button"
          onClick={toggleLang}
          aria-label={lang === "vi" ? "Switch to English" : "Chuyển sang tiếng Việt"}
          title={lang === "vi" ? "Switch to English" : "Chuyển sang tiếng Việt"}
          className={`${iconBtn} text-xs font-semibold max-sm:hidden`}
        >
          {lang.toUpperCase()}
        </button>
        {loggedIn ? (
          <AccountMenu email={email} open={menuOpen} onToggle={() => { setMenuOpen((v) => !v); setBellOpen(false); }} onClose={() => setMenuOpen(false)} onOpenNotifications={() => setBellOpen(true)} />
        ) : (
          <Link href={account} className="inline-flex h-10 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-xl px-3 text-sm font-medium text-foreground/70 outline-none transition-colors hover:bg-[var(--item-hover)] hover:text-foreground">
            {t(lang, "topbar.login")}
          </Link>
        )}
      </div>
    </header>
  );
}
