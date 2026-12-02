"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRight, Menu, Moon, Plus, Sun } from "lucide-react";
import AccountMenu, { NotificationsBell } from "./AccountMenu";
import { useSession } from "./useSession";
import { useToast } from "./Toast";
import { setLang, t, useLang, type Lang } from "./language";
import { applyTheme, isDarkNow } from "./theme";

type Crumb = { label: string; href?: string };

// Breadcrumb nhiều tầng trên topbar cho mọi trang: Trang chủ > mục cha >
// trang hiện tại (vd: acc cộng đồng → Trang chủ > Tài khoản game > Acc
// cộng đồng). Mục cha lấy theo cây sidebar (Tài khoản game → /game-accounts,
// Tài liệu → /docs...); trang chi tiết (slug/id/code động) lấy nhãn chung
// "Chi tiết" vì topbar không biết tên món. Mục cuối không có href.
function breadcrumbFor(pathname: string, lang: Lang): Crumb[] {
  const home: Crumb = { label: t(lang, "chrome.crumb.home"), href: "/" };
  const seg = (key: string, href?: string): Crumb => ({ label: t(lang, key), href });
  const exact: Record<string, Crumb[]> = {
    "/store": [seg("chrome.crumb.store")],
    "/store/coiz": [seg("chrome.crumb.store", "/store"), seg("chrome.crumb.coiz")],
    "/store/acc-game": [seg("chrome.crumb.gameAccounts", "/game-accounts"), seg("chrome.crumb.individualAccounts")],
    "/store/cong-dong": [seg("chrome.crumb.gameAccounts", "/game-accounts"), seg("chrome.crumb.communityAccounts")],
    "/store/tui-mu": [seg("chrome.crumb.gameAccounts", "/game-accounts"), seg("chrome.crumb.mysteryAccounts")],
    "/game-accounts": [seg("chrome.crumb.gameAccounts")],
    "/keys": [seg("chrome.crumb.keys")],
    "/keys/mod-menu": [seg("chrome.crumb.keys", "/keys"), seg("chrome.crumb.modMenu")],
    "/keys/roblox": [seg("chrome.crumb.keys", "/keys"), seg("chrome.crumb.roblox")],
    "/keys/activate": [seg("chrome.crumb.keys", "/keys"), seg("chrome.crumb.activateKey")],
    "/keys/apps": [seg("chrome.crumb.keys", "/keys"), seg("chrome.crumb.activateKey")],
    "/licenses": [seg("chrome.crumb.keys", "/keys"), { label: "License ứng dụng" }],
    "/keys/claim": [seg("chrome.crumb.keys", "/keys"), seg("chrome.crumb.claimKey")],
    "/key/receive": [seg("chrome.crumb.keys", "/keys"), seg("chrome.crumb.claimKey")],
    "/courses": [seg("chrome.crumb.courses")],
    "/tools": [seg("chrome.crumb.tools")],
    "/docs": [seg("chrome.crumb.docs")],
    "/docs/mc": [seg("chrome.crumb.docs", "/docs"), seg("chrome.crumb.docsMc")],
    "/docs/roblox": [seg("chrome.crumb.docs", "/docs"), seg("chrome.crumb.docsRoblox")],
    "/account": [seg("chrome.crumb.account")],
    "/profile": [seg("chrome.crumb.profile")],
    "/orders": [seg("chrome.crumb.orders")],
    "/orders/new": [seg("chrome.crumb.orders", "/orders"), seg("chrome.crumb.ordersNew")],
    "/history": [seg("chrome.crumb.history")],
    "/lucky-wheel": [seg("chrome.crumb.luckyWheel")],
    "/payment": [seg("chrome.crumb.payment")],
    "/downloads": [seg("chrome.crumb.downloads")],
    "/contact": [seg("chrome.crumb.contact")],
    "/privacy": [seg("chrome.crumb.privacy")],
    "/terms": [seg("chrome.crumb.terms")],
    "/forum": [seg("chrome.crumb.forum")],
    "/messages": [seg("chrome.crumb.messages")],
    "/chat-cong-dong": [seg("chrome.crumb.communityChat")],
    "/assistant": [seg("chrome.crumb.assistant")],
    "/my-shop": [seg("chrome.crumb.myShop")],
    "/roblox": [seg("chrome.crumb.roblox")],
    "/roblox/docs": [seg("chrome.crumb.roblox", "/roblox"), seg("chrome.crumb.docsRoblox")],
    "/minecraft": [seg("chrome.crumb.minecraft")],
    "/minecraft/pay": [seg("chrome.crumb.minecraft", "/minecraft"), seg("chrome.crumb.minecraftPay")],
    "/login": [seg("chrome.crumb.login")],
    "/register": [seg("chrome.crumb.register")],
    "/admin": [seg("chrome.crumb.admin")],
    "/admin/orders": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminOrders")],
    "/admin/users": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminUsers")],
    "/admin/products": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminProducts")],
    "/admin/keys": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminKeys")],
    "/admin/wallet": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminWallet")],
    "/admin/lucky-wheel": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminLuckyWheel")],
    "/admin/content": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminContent")],
    "/admin/settings": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminSettings")],
    "/admin/game-accounts": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminGameAccounts")],
    "/admin/downloads": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminDownloads")],
    "/admin/vouchers": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminVouchers")],
    "/admin/external-accounts": [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.adminExternalAccounts")],
  };
  // Trang chi tiết: tiền tố dài nhất khớp trước.
  const prefixes: [string, Crumb[]][] = [
    ["/store/cong-dong/", [seg("chrome.crumb.gameAccounts", "/game-accounts"), seg("chrome.crumb.communityAccounts", "/store/cong-dong"), seg("chrome.crumb.detail")]],
    ["/store/tui-mu/", [seg("chrome.crumb.gameAccounts", "/game-accounts"), seg("chrome.crumb.mysteryAccounts", "/store/tui-mu"), seg("chrome.crumb.detail")]],
    ["/store/acc-game/nguon/", [seg("chrome.crumb.gameAccounts", "/game-accounts"), seg("chrome.crumb.individualAccounts", "/store/acc-game"), seg("chrome.crumb.detail")]],
    ["/store/acc-game/", [seg("chrome.crumb.gameAccounts", "/game-accounts"), seg("chrome.crumb.individualAccounts", "/store/acc-game"), seg("chrome.crumb.detail")]],
    ["/store/", [seg("chrome.crumb.store", "/store"), seg("chrome.crumb.detail")]],
    ["/courses/", [seg("chrome.crumb.courses", "/courses"), seg("chrome.crumb.detail")]],
    ["/tools/", [seg("chrome.crumb.tools", "/tools"), seg("chrome.crumb.detail")]],
    ["/forum/", [seg("chrome.crumb.forum", "/forum"), seg("chrome.crumb.detail")]],
    ["/stores/", [seg("chrome.crumb.shop"), seg("chrome.crumb.detail")]],
    ["/key/free/", [seg("chrome.crumb.keys", "/keys"), seg("chrome.crumb.freeKey")]],
    ["/keys/", [seg("chrome.crumb.keys", "/keys"), seg("chrome.crumb.detail")]],
    ["/admin/", [seg("chrome.crumb.admin", "/admin"), seg("chrome.crumb.detail")]],
    ["/docs/", [seg("chrome.crumb.docs", "/docs"), seg("chrome.crumb.detail")]],
    ["/account/", [seg("chrome.crumb.account")]],
  ];
  if (pathname === "/") return [home];
  const hit = exact[pathname];
  if (hit) return [home, ...hit];
  for (const [prefix, chain] of prefixes) {
    if (pathname.startsWith(prefix)) return [home, ...chain];
  }
  return [home, { label: "GumballZ Hub" }];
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
  // Breadcrumb nhiều tầng theo route (xem breadcrumbFor ở trên); mục không
  // phải cuối ẩn trên mobile, mục cuối text-base font-semibold.
  const items = breadcrumbFor(pathname, lang);
  const [bellOpen, setBellOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Khởi tạo = true (giá trị SSR của isDarkNow() khi không có window) rồi
  // đồng bộ sau mount: tránh hydration mismatch khi theme đã lưu là light
  // (server render icon Sun, client render icon Moon).
  const [dark, setDark] = useState(true);

  // Đồng bộ icon khi theme đổi từ nơi khác (vd: mục Giao diện trong
  // AccountMenu) — applyTheme phát sự kiện gz-theme-change.
  useEffect(() => {
    const sync = () => setDark(isDarkNow());
    sync();
    window.addEventListener("gz-theme-change", sync);
    return () => window.removeEventListener("gz-theme-change", sync);
  }, []);

  function toggleLang() {
    const next = lang === "vi" ? "en" : "vi";
    setLang(next);
    toast(t(next, "chrome.topbar.langSwitchedTitle"), { kind: "info", message: t(next, "chrome.topbar.langSwitchedMsg") });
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
                <li key={item.href ?? item.label} className={last ? "flex min-w-0 items-center" : "hidden min-w-0 items-center sm:flex"}>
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
          aria-label={dark ? t(lang, "chrome.topbar.themeLight") : t(lang, "chrome.topbar.themeDark")}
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
