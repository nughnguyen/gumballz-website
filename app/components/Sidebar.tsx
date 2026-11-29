"use client";

import Link from "next/link";
import Image from "next/image";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { BookOpen, ChevronDown, Coins, Dices, Gamepad2, Globe, GraduationCap, History, Home, KeyRound, MessageCircle, MessageSquare, MessagesSquare, Moon, Package, Plug, ShieldCheck, Store, Sun, Wallet, Wrench } from "lucide-react";
import { useSession } from "./useSession";
import { setLang, t, useLang, type Lang } from "./language";
import { applyTheme, isDarkNow } from "./theme";

const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

// Hàng mục sidebar theo chunk layout gốc của Chocode:
// h-10, gap-2.5, px-3, rounded-xl, text-sm; active = bg-primary-light + font-medium + text-primary.
const itemBase = "flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-sm outline-none transition-colors";
const itemIdle = "text-foreground/70 hover:bg-[var(--item-hover)] hover:text-foreground";
const itemActive = "bg-primary-light font-medium text-primary";

type NavItem = { label: string; href: string; icon: React.ComponentType<{ size?: number | string; className?: string }>; children?: { label: string; href: string; platform: string | null }[] };
type NavGroup = { label: string; items: NavItem[] };

function buildGroups(lang: Lang): NavGroup[] {
  return [
    {
      label: t(lang, "nav.account"),
      items: [
        { label: t(lang, "nav.home"), href: "/", icon: Home },
        { label: t(lang, "nav.orders"), href: "/orders", icon: Package },
        { label: t(lang, "nav.purchased"), href: "/history", icon: History },
        { label: t(lang, "nav.wallet"), href: "/account", icon: Wallet },
      ],
    },
    {
      // Thứ tự theo nhóm KHÁM PHÁ của Chocode (Sản phẩm, Khoá học, Thư viện Tool, Thuê API, Tài liệu):
      // "Tài liệu" là mục /docs (trang hub chia 3 mục), nằm CUỐI nhóm, mở rộng thành
      // danh sách con: Tài liệu API (+ lọc nền tảng TikTok/ChatGPT/Gemini/Shopee qua
      // /docs/api?platform=<platform>), Tài liệu Minecraft (/docs/mc) và Tài liệu Roblox (/docs/roblox).
      // Các mục riêng của GumballZ (Tài khoản game, Key, Nạp Coiz, Vòng quay) giữ nguyên vì đều có trang thật.
      // Khoá học hiện chưa có nội dung nên trang /courses chỉ hiện trạng thái trống.
      label: t(lang, "nav.explore"),
      items: [
        { label: t(lang, "nav.products"), href: "/store", icon: Store },
        { label: t(lang, "nav.courses"), href: "/courses", icon: GraduationCap },
        { label: t(lang, "nav.tools"), href: "/tools", icon: Wrench },
        { label: t(lang, "nav.gameAccounts"), href: "/store/cong-dong", icon: Gamepad2 },
        { label: t(lang, "nav.keys"), href: "/keys", icon: KeyRound },
        { label: t(lang, "nav.rentApi"), href: "/rent-api", icon: Plug },
        { label: t(lang, "nav.coiz"), href: "/store/coiz", icon: Coins },
        { label: t(lang, "nav.luckyWheel"), href: "/lucky-wheel", icon: Dices },
        {
          // Nhãn viết trực tiếp (không thêm key vào language.ts — ngoài phạm vi 4 file):
          // tên API là danh từ riêng, giống nhau ở cả 2 ngôn ngữ.
          label: lang === "vi" ? "Tài liệu" : "Docs",
          href: "/docs",
          icon: BookOpen,
          children: [
            { label: lang === "vi" ? "Tài liệu API" : "API Docs", href: "/docs/api", platform: null },
            { label: "TikTok API", href: "/docs/api?platform=tiktok", platform: "tiktok" },
            { label: "ChatGPT API", href: "/docs/api?platform=chatgpt", platform: "chatgpt" },
            { label: "Gemini API", href: "/docs/api?platform=gemini", platform: "gemini" },
            { label: "Shopee API", href: "/docs/api?platform=shopee", platform: "shopee" },
            { label: lang === "vi" ? "Tài liệu Minecraft" : "Minecraft Docs", href: "/docs/mc", platform: null },
            { label: lang === "vi" ? "Tài liệu Roblox" : "Roblox Docs", href: "/docs/roblox", platform: null },
          ],
        },
      ],
    },
    {
      label: t(lang, "nav.community"),
      items: [
        { label: t(lang, "nav.forum"), href: "/forum", icon: MessagesSquare },
        { label: t(lang, "nav.messages"), href: "/messages", icon: MessageSquare },
        { label: t(lang, "nav.contact"), href: "/contact", icon: MessageCircle },
      ],
    },
    {
      label: t(lang, "nav.selling"),
      items: [
        { label: t(lang, "nav.myShop"), href: "/my-shop", icon: Store },
      ],
    },
  ];
}

// Danh sách con của /docs (Tài liệu). Gốc Chocode highlight nền tảng đang xem
// (dựa vào ?platform= trên /docs/api, mặc định "all"); "Tài liệu API" active khi
// đang ở /docs/api không có ?platform= (hoặc ?platform=all); "Tài liệu Minecraft"
// active khi ở /docs/mc, "Tài liệu Roblox" active khi ở /docs/roblox.
// Trang hub /docs không highlight mục con nào (đang ở trang chọn mục).
function ApiDocsSubList({ activePath, activePlatform, onNavigate }: { activePath: string | null; activePlatform: string | null; onNavigate?: () => void }) {
  const lang = useLang();
  const groups = buildGroups(lang);
  const docs = groups[1].items.find((i) => i.href === "/docs");
  const children = docs?.children ?? [];
  return (
    <ul className="ml-5 flex min-h-0 flex-col gap-1 overflow-hidden border-l border-border-strong pl-3">
      {children.map((sub, i) => {
        const active =
          activePath === "/docs/api"
            ? sub.href.startsWith("/docs/api") && (sub.platform ?? "all") === (activePlatform ?? "all")
            : activePath !== null && sub.href === activePath;
        return (
          <li key={sub.href} className={cx(i === 0 && "mt-1")}>
            <Link
              href={sub.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex h-8 items-center truncate rounded-lg px-3 text-sm outline-none transition-colors",
                active ? "font-medium text-primary" : "text-foreground/70 hover:bg-[var(--item-hover)] hover:text-foreground",
              )}
            >
              <span className="truncate">{sub.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ApiDocsSubListActive({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activePath = pathname === "/docs/api" || pathname === "/docs/mc" || pathname === "/docs/roblox" ? pathname : null;
  const activePlatform = pathname === "/docs/api" ? searchParams.get("platform") : null;
  return <ApiDocsSubList activePath={activePath} activePlatform={activePlatform} onNavigate={onNavigate} />;
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { isAdmin, loggedIn } = useSession();
  const lang = useLang();
  const groups = buildGroups(lang);
  const [apiDocsOpen, setApiDocsOpen] = useState(true);
  const [dark, setDark] = useState(() => isDarkNow());
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    applyTheme(next ? "dark" : "light");
  }

  return (
    <div className="flex h-full flex-col">
      {/* Logo: h-16, border-b border-border, px-4 — đúng chunk gốc. */}
      <div className="flex h-16 shrink-0 items-center border-b border-border px-4">
        <Link href="/" onClick={onNavigate} className="flex h-full items-center gap-2.5 outline-none" aria-label="Về trang chủ">
          <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-primary text-white shadow-[var(--elevation-card)]">
            <Image src="/logo.png" alt="GumballZ Hub" fill sizes="40px" className="object-cover" />
          </span>
          <span className="min-w-0 leading-tight">
            <span translate="no" className="block truncate text-[17px] font-black tracking-tight text-foreground">
              GumballZ <span className="text-primary">Hub</span>
            </span>
            {/* Dòng chữ dưới logo theo quan sát thật trên chocode.com.vn (đã đăng nhập):
                "DEV PLATFORM" là chữ chung chung, giữ nguyên, không phải tên Chocode.
                (Chuỗi này không có trong JS chunk layout đã lưu nên đối chiếu theo quan sát.) */}
            <span className="block text-[10px] font-bold uppercase tracking-[.18em] text-muted">DEV PLATFORM</span>
          </span>
        </Link>
      </div>
      <nav aria-label="Điều hướng chính" className="flex flex-1 flex-col overflow-y-auto p-3">
        {groups.map((group, gi) => (
          <div key={group.label} className={cx(gi > 0 && "mt-4")}>
            <p className="flex h-10 items-center px-3 text-xs font-medium uppercase tracking-wide text-muted">{group.label}</p>
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                if (item.children) {
                  return (
                    <li key={item.label}>
                      <div className="relative">
                        <Link
                          href={item.href}
                          onClick={onNavigate}
                          aria-current={active ? "page" : undefined}
                          className={cx(itemBase, active ? itemActive : itemIdle, "pr-10")}
                        >
                          <Icon size={16} className="shrink-0" />
                          <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        </Link>
                        <button
                          type="button"
                          aria-label={apiDocsOpen ? "Thu gọn tài liệu" : "Mở rộng tài liệu"}
                          aria-expanded={apiDocsOpen}
                          aria-controls="sidebar-api-docs-menu"
                          onClick={() => setApiDocsOpen(!apiDocsOpen)}
                          className={cx(
                            "absolute right-1 top-1 grid size-8 cursor-pointer place-items-center rounded-lg outline-none transition-colors",
                            active ? "text-primary" : "text-muted hover:text-foreground",
                          )}
                        >
                          <ChevronDown size={16} className={cx("transition-transform duration-200 motion-reduce:transition-none", !apiDocsOpen && "-rotate-90")} />
                        </button>
                      </div>
                      <div id="sidebar-api-docs-menu" className={cx("grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none", apiDocsOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                        <Suspense fallback={<ApiDocsSubList activePath={null} activePlatform={null} onNavigate={onNavigate} />}>
                          <ApiDocsSubListActive onNavigate={onNavigate} />
                        </Suspense>
                      </div>
                    </li>
                  );
                }
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cx(itemBase, active ? itemActive : itemIdle)}
                    >
                      <Icon size={16} className="shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      {/* Chưa đăng nhập (chỉ mobile — desktop đã có nút theme/ngôn ngữ trên topbar): giống gốc. */}
      {!loggedIn && (
        <div className="flex shrink-0 flex-col gap-1 p-3 pt-0 sm:hidden">
          <button type="button" onClick={toggleTheme} className={cx(itemBase, itemIdle)}>
            {dark ? <Sun size={16} className="shrink-0" /> : <Moon size={16} className="shrink-0" />}
            <span className="min-w-0 flex-1 truncate text-left">{t(lang, "menu.theme")}</span>
            <span className="shrink-0 text-xs text-muted">{dark ? t(lang, "menu.dark") : t(lang, "menu.light")}</span>
          </button>
          <button type="button" onClick={() => setLang(lang === "vi" ? "en" : "vi")} className={cx(itemBase, itemIdle)}>
            <Globe size={16} className="shrink-0" />
            <span className="min-w-0 flex-1 truncate text-left">{t(lang, "menu.language")}</span>
            <span className="shrink-0 text-xs text-muted">{lang === "vi" ? "Tiếng Việt" : "English"}</span>
          </button>
        </div>
      )}
      {/* Admin: mục riêng dưới cùng, giống gốc (gốc còn có "Về trang khách" khi đang ở trang admin,
          nhưng SiteChrome không render sidebar ở /admin nên chỉ cần chiều này). */}
      {isAdmin && (
        <div className="flex shrink-0 flex-col gap-1 p-3">
          <Link href="/admin" onClick={onNavigate} className={cx(itemBase, itemIdle)}>
            <ShieldCheck size={16} className="shrink-0" />
            <span className="min-w-0 flex-1 truncate">{t(lang, "nav.adminPage")}</span>
          </Link>
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const m = window.matchMedia("(max-width: 1023.98px)");
    const update = () => setIsMobile(m.matches);
    update();
    m.addEventListener("change", update);
    return () => m.removeEventListener("change", update);
  }, []);

  // Đóng drawer khi đổi route — giống gốc (useEffect trên pathname).
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  // Mobile mở drawer: Escape để đóng + khóa cuộn nền — giống gốc.
  useEffect(() => {
    if (!open || !isMobile) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prev;
    };
  }, [open, isMobile, onClose]);

  return (
    <>
      {/* Overlay mobile: bg-black/15, giống gốc. */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={cx(
          "fixed inset-0 z-40 bg-black/15 transition-opacity ease-[cubic-bezier(0.32,0.72,0,1)] lg:hidden",
          open ? "opacity-100 duration-500" : "pointer-events-none opacity-0 duration-300",
        )}
      />
      {/* Một aside duy nhất (desktop + mobile), trượt bằng translate — giống gốc. */}
      <aside
        aria-label="Điều hướng chính"
        inert={isMobile && !open ? true : undefined}
        className={cx(
          "fixed inset-y-0 left-0 z-50 flex h-dvh w-64 max-w-[calc(100vw-56px)] flex-col bg-surface transition-transform ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none lg:translate-x-0 lg:shadow-none",
          open ? "translate-x-0 shadow-modal duration-500" : "-translate-x-full duration-300",
        )}
      >
        <SidebarContent onNavigate={onClose} />
      </aside>
    </>
  );
}
