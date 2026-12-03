"use client";

import Link from "next/link";
import Image from "next/image";
import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { BookOpen, ChevronDown, Coins, Dices, Gamepad2, Globe, GraduationCap, History, Home, KeyRound, MessageCircle, MessageSquare, MessagesSquare, Moon, Package, Plug, ShieldCheck, Store, Sun, Users, Wallet, Wrench } from "lucide-react";
import { useSession } from "./useSession";
import { setLang, t, tf, useLang, type Lang } from "./language";
import { applyTheme, isDarkNow } from "./theme";
import { fetchCmsSettings, type CmsSidebarGroup, type CmsSidebarItem } from "@/app/lib/cms";

export type { CmsSidebarGroup, CmsSidebarItem } from "@/app/lib/cms";

const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

// Hàng mục sidebar theo chunk layout gốc:
// h-10, gap-2.5, px-3, rounded-xl, text-sm; active = bg-primary-light + font-medium + text-primary.
const itemBase = "flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-sm outline-none transition-colors";
const itemIdle = "text-foreground/70 hover:bg-[var(--item-hover)] hover:text-foreground";
const itemActive = "bg-primary-light font-medium text-primary";

// Cấu trúc menu mặc định — chép y nguyên từ buildGroups cũ (nhãn vi/en lấy
// từ language.ts cho các key nav.* hiện tại; href/icon/children y nguyên).
// KHÔNG chứa Cody AI (nav.assistant / /assistant đã xoá, không thêm lại).
// Thứ tự theo nhóm KHÁM PHÁ (Sản phẩm, Khoá học, Thư viện Tool,
// Tài khoản game, Key, Thuê API, Nạp Coiz, Vòng quay, Tài liệu cuối nhóm).
export const DEFAULT_SIDEBAR: CmsSidebarGroup[] = [
  {
    label: "Tài khoản",
    labelEn: "Account",
    items: [
      { label: "Trang chủ", labelEn: "Home", href: "/", icon: "home" },
      { label: "Đơn dịch vụ", labelEn: "Service orders", href: "/orders", icon: "package" },
      { label: "Đã mua", labelEn: "Purchased", href: "/history", icon: "history" },
      { label: "Ví tiền", labelEn: "Wallet", href: "/account", icon: "wallet" },
    ],
  },
  {
    label: "Khám phá",
    labelEn: "Explore",
    items: [
      { label: "Sản phẩm", labelEn: "Products", href: "/store", icon: "store" },
      { label: "Khoá học", labelEn: "Courses", href: "/courses", icon: "graduation-cap" },
      { label: "Thư viện Tool", labelEn: "Tool library", href: "/tools", icon: "wrench" },
      { label: "Tài khoản game", labelEn: "Game accounts", href: "/game-accounts", icon: "gamepad-2",
        children: [
          { label: "Acc game riêng", labelEn: "Individual accounts", href: "/store/acc-game" },
          { label: "Túi mù tài khoản", labelEn: "Mystery accounts", href: "/store/tui-mu" },
          { label: "Acc cộng đồng", labelEn: "Community accounts", href: "/store/cong-dong" },
        ] },
      { label: "Key", labelEn: "Keys", href: "/keys", icon: "key-round",
        children: [
          { label: "Mod Menu", labelEn: "Mod Menu", href: "/keys/mod-menu" },
          { label: "Roblox", labelEn: "Roblox", href: "/keys/roblox" },
          { label: "Kích hoạt bản quyền", labelEn: "Activate license", href: "/keys/apps" },
          { label: "Kiểm tra key", labelEn: "Check key", href: "/keys/activate" },
        ] },
      { label: "Nạp Coiz", labelEn: "Top up Coiz", href: "/store/coiz", icon: "coins" },
      { label: "Vòng quay may mắn", labelEn: "Lucky wheel", href: "/lucky-wheel", icon: "dices" },
      {
        // Nhãn viết trực tiếp (không thêm key vào language.ts):
        // tên API là danh từ riêng, giống nhau ở cả 2 ngôn ngữ.
        label: "Tài liệu",
        labelEn: "Docs",
        href: "/docs",
        icon: "book-open",
        children: [
          { label: "Tài liệu Minecraft", labelEn: "Minecraft Docs", href: "/docs/mc" },
          { label: "Tài liệu Roblox", labelEn: "Roblox Docs", href: "/docs/roblox" },
        ],
      },
    ],
  },
  {
    label: "Cộng đồng",
    labelEn: "Community",
    items: [
      { label: "Diễn đàn", labelEn: "Forum", href: "/forum", icon: "messages-square" },
      { label: "Tin nhắn", labelEn: "Messages", href: "/messages", icon: "message-square" },
      { label: "Chat cộng đồng", labelEn: "Community chat", href: "/chat-cong-dong", icon: "users" },
      { label: "Liên hệ", labelEn: "Contact", href: "/contact", icon: "message-circle" },
    ],
  },
  {
    label: "Bán hàng",
    labelEn: "Selling",
    items: [
      { label: "Gian hàng của tôi", labelEn: "My shop", href: "/my-shop", icon: "store" },
    ],
  },
];

type SidebarIcon = React.ComponentType<{ size?: number | string; className?: string }>;

const SIDEBAR_ICONS: Record<string, SidebarIcon> = {
  home: Home,
  package: Package,
  history: History,
  wallet: Wallet,
  store: Store,
  "graduation-cap": GraduationCap,
  wrench: Wrench,
  "gamepad-2": Gamepad2,
  "key-round": KeyRound,
  plug: Plug,
  coins: Coins,
  dices: Dices,
  "book-open": BookOpen,
  "messages-square": MessagesSquare,
  "message-square": MessageSquare,
  "message-circle": MessageCircle,
  "users": Users,
  "shield-check": ShieldCheck,
};

const DEFAULT_SIDEBAR_ICON = Package;

type NavItem = { label: string; href: string; icon: React.ComponentType<{ size?: number | string; className?: string }>; children?: { label: string; href: string; platform: string | null }[] };
type NavGroup = { label: string; items: NavItem[] };

// platform của mục con suy ra từ ?platform= trong href (không lưu riêng trong CMS).
function platformFromHref(href: string): string | null {
  try {
    return new URL(href, "http://localhost").searchParams.get("platform");
  } catch {
    return null;
  }
}

// Nhãn hiển thị theo ngôn ngữ hiện tại; mục hidden thì bỏ qua.
function resolveGroups(lang: Lang, source: CmsSidebarGroup[]): NavGroup[] {
  const pick = (label: string, labelEn?: string) => (lang === "en" && labelEn ? labelEn : label);
  return source
    .map((g) => ({
      label: pick(g.label, g.labelEn),
      items: g.items
        .filter((it) => !it.hidden)
        .map((it) => ({
          label: pick(it.label, it.labelEn),
          href: it.href,
          icon: (it.icon ? SIDEBAR_ICONS[it.icon] : undefined) ?? DEFAULT_SIDEBAR_ICON,
          children: it.children?.map((c) => ({ label: pick(c.label, c.labelEn), href: c.href, platform: platformFromHref(c.href) })),
        })),
    }))
    .filter((g) => g.items.length > 0);
}

function isCmsSidebarItem(v: unknown): v is CmsSidebarItem {
  if (!v || typeof v !== "object") return false;
  const it = v as Record<string, unknown>;
  if (typeof it.label !== "string" || typeof it.href !== "string") return false;
  if (it.children !== undefined) {
    if (!Array.isArray(it.children)) return false;
    if (!it.children.every((c) => !!c && typeof c === "object" && typeof (c as Record<string, unknown>).label === "string" && typeof (c as Record<string, unknown>).href === "string")) return false;
  }
  return true;
}

function parseCmsSidebar(value: unknown): CmsSidebarGroup[] | null {
  // Giá trị CMS thật là { groups: [...] } (theo app/lib/cms.ts); mảng trần chỉ để dự phòng.
  const arr = Array.isArray(value) ? value : (value && typeof value === "object" ? (value as Record<string, unknown>).groups : undefined);
  if (!Array.isArray(arr)) return null;
  const groups: CmsSidebarGroup[] = [];
  for (const g of arr) {
    if (!g || typeof g !== "object") continue;
    const rec = g as Record<string, unknown>;
    if (typeof rec.label !== "string" || !Array.isArray(rec.items)) continue;
    const items = rec.items.filter(isCmsSidebarItem);
    if (items.length === 0) continue;
    groups.push({
      label: rec.label,
      labelEn: typeof rec.labelEn === "string" ? rec.labelEn : undefined,
      items,
    });
  }
  return groups.length > 0 ? groups : null;
}

// Danh sách con của /docs (Tài liệu). Gốc highlight nền tảng đang xem
// (dựa vào ?platform= trên /docs/api, mặc định "all"); "Tài liệu API" active khi
// đang ở /docs/api không có ?platform= (hoặc ?platform=all); "Tài liệu Minecraft"
// active khi ở /docs/mc, "Tài liệu Roblox" active khi ở /docs/roblox.
// Trang hub /docs không highlight mục con nào (đang ở trang chọn mục).
function ApiDocsSubList({ children, activePath, activePlatform, onNavigate }: { children: { label: string; href: string; platform: string | null }[]; activePath: string | null; activePlatform: string | null; onNavigate?: () => void }) {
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

function ApiDocsSubListActive({ children, onNavigate }: { children: { label: string; href: string; platform: string | null }[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const activePath = pathname === "/docs/api" || pathname === "/docs/mc" || pathname === "/docs/roblox" ? pathname : null;
  const activePlatform = pathname === "/docs/api" ? searchParams.get("platform") : null;
  return <ApiDocsSubList children={children} activePath={activePath} activePlatform={activePlatform} onNavigate={onNavigate} />;
}

// Danh sách con cho các nhóm mở rộng khác (vd Tài khoản game): highlight mục con
// khi đang ở chính trang đó hoặc trang chi tiết bên trong (so khớp theo tiền tố
// dài nhất, vd /store/acc-game/[slug] vẫn highlight "Acc game riêng").
function GenericSubListActive({ children, onNavigate }: { children: { label: string; href: string; platform: string | null }[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  const activePath = children.filter((c) => pathname === c.href || pathname.startsWith(`${c.href}/`)).sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null;
  return <ApiDocsSubList children={children} activePath={activePath} activePlatform={null} onNavigate={onNavigate} />;
}

const COMMUNITY_CHAT_HREF = "/chat-cong-dong";

const COMMUNITY_CHAT_ITEM: CmsSidebarItem = {
  label: "Chat cộng đồng",
  labelEn: "Community chat",
  href: COMMUNITY_CHAT_HREF,
  icon: "users",
};

// Sidebar production đọc cms_sidebar đã tùy biến trong Supabase — mục "Chat
// cộng đồng" có thể thiếu trong dữ liệu đó nên không có đường vào trang chat
// dù /chat-cong-dong vẫn chạy. Hàm này đảm bảo mục chat luôn có: đã có thì
// giữ nguyên (không trùng, kể cả mục đang ẩn), chưa có thì chèn vào nhóm
// "Cộng đồng" (sau "Tin nhắn" nếu có, không thì cuối nhóm) hoặc thêm nhóm
// mới ở cuối. Hàm thuần, không mutate mảng gốc.
function ensureCommunityChat(groups: CmsSidebarGroup[]): CmsSidebarGroup[] {
  const hasChat = groups.some((g) =>
    g.items.some((it) => it.href === COMMUNITY_CHAT_HREF || it.children?.some((c) => c.href === COMMUNITY_CHAT_HREF)),
  );
  if (hasChat) return groups;
  const communityIdx = groups.findIndex((g) => g.label === "Cộng đồng" || g.labelEn === "Community");
  if (communityIdx === -1) {
    return [...groups, { label: "Cộng đồng", labelEn: "Community", items: [{ ...COMMUNITY_CHAT_ITEM }] }];
  }
  return groups.map((g, i) => {
    if (i !== communityIdx) return g;
    const items = [...g.items];
    const afterMessages = items.findIndex((it) => it.href === "/messages" || it.label === "Tin nhắn" || it.labelEn === "Messages");
    items.splice(afterMessages === -1 ? items.length : afterMessages + 1, 0, { ...COMMUNITY_CHAT_ITEM });
    return { ...g, items };
  });
}

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { isAdmin, loggedIn } = useSession();
  const lang = useLang();
  const [cmsGroups, setCmsGroups] = useState<CmsSidebarGroup[] | null>(null);

  useEffect(() => {
    let active = true;
    void fetchCmsSettings(["cms_sidebar"]).then((settings) => {
      if (!active) return;
      const parsed = parseCmsSidebar(settings["cms_sidebar"]);
      if (parsed) setCmsGroups(parsed);
    });
    return () => {
      active = false;
    };
  }, []);

  const groups = resolveGroups(lang, ensureCommunityChat(cmsGroups ?? DEFAULT_SIDEBAR));
  // Trạng thái mở/đóng từng nhóm có mục con (Tài liệu, Tài khoản game...):
  // mặc định mở (giống nhóm Tài liệu trước đây), khoá theo href của mục cha.
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  // Nhóm mở khi được ghim (bấm chevron) hoặc đang di chuột vào. Mặc định
  // ĐÓNG hết khi mới vào web; di chuột vào thì xổ ra, bấm vào thì mở hẳn.
  const [hoverGroup, setHoverGroup] = useState<string | null>(null);
  const isGroupOpen = (href: string) => (openGroups[href] ?? false) || hoverGroup === href;
  const toggleGroup = (href: string) => setOpenGroups((m) => ({ ...m, [href]: !(m[href] ?? false) }));
  // Khởi tạo = true (giá trị SSR của isDarkNow() khi không có window) rồi
  // đồng bộ sau mount: tránh hydration mismatch khi theme đã lưu là light
  // (server render icon Sun, client render icon Moon) — giống Topbar.
  const [dark, setDark] = useState(true);
  useEffect(() => {
    const sync = () => setDark(isDarkNow());
    sync();
    window.addEventListener("gz-theme-change", sync);
    return () => window.removeEventListener("gz-theme-change", sync);
  }, []);
  // Mục đang xem = href dài nhất khớp pathname (khớp đúng hoặc tiền tố).
  // Cách cũ (tiền tố từng mục) làm "Sản phẩm" (/store) sáng cả khi đang ở
  // /store/acc-game, /store/tui-mu, /store/cong-dong — người dùng tưởng bị
  // nhảy về tab Sản phẩm. Cách mới chỉ sáng đúng 1 mục cha (nhóm chứa mục
  // con khớp) + mục con đó; chi tiết sản phẩm /store/[slug] vẫn sáng Sản phẩm.
  const activeHref = groups
    .flatMap((g) => g.items.flatMap((it) => [it.href, ...(it.children?.map((c) => c.href) ?? [])]))
    .filter((h) => pathname === h || (h !== "/" && pathname.startsWith(`${h}/`)))
    .sort((a, b) => b.length - a.length)[0] ?? null;
  const isActive = (item: NavItem) =>
    item.href === activeHref || (item.children?.some((c) => c.href === activeHref) ?? false);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    applyTheme(next ? "dark" : "light");
  }

  return (
    <div className="flex h-full flex-col">
      {/* Logo: h-16, border-b border-border, px-4 — đúng chunk gốc. */}
      <div className="flex h-16 shrink-0 items-center border-b border-border px-4">
        <Link href="/" onClick={onNavigate} className="flex h-full items-center gap-2.5 outline-none" aria-label={t(lang, "chrome.sidebar.home")}>
          <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-primary text-white shadow-[var(--elevation-card)]">
            <Image src="/logo.png" alt="GumballZ Hub" fill sizes="40px" className="object-cover" />
          </span>
          <span className="min-w-0 leading-tight">
            <span translate="no" className="block truncate text-[17px] font-black tracking-tight text-foreground">
              GumballZ <span className="text-primary">Hub</span>
            </span>
            {/* Dòng chữ dưới logo theo quan sát thật (đã đăng nhập):
                "DEV PLATFORM" là chữ chung chung, giữ nguyên.
                (Chuỗi này không có trong JS chunk layout đã lưu nên đối chiếu theo quan sát.) */}
            <span className="block text-[10px] font-bold uppercase tracking-[.18em] text-muted">DEV PLATFORM</span>
          </span>
        </Link>
      </div>
      <nav aria-label={t(lang, "chrome.sidebar.navMain")} className="flex flex-1 flex-col overflow-y-auto p-3">
        {groups.map((group, gi) => (
          <div key={group.label} className={cx(gi > 0 && "mt-4")}>
            <p className="flex h-10 items-center px-3 text-xs font-medium uppercase tracking-wide text-muted">{group.label}</p>
            <ul className="flex flex-col gap-1">
              {group.items.map((item, ii) => {
                const active = isActive(item);
                const Icon = item.icon;
                if (item.children) {
                  const open = isGroupOpen(item.href);
                  const submenuId = `sidebar-submenu-${gi}-${ii}`;
                  return (
                    <li
                      key={item.label}
                      onMouseEnter={() => setHoverGroup(item.href)}
                      onMouseLeave={() => setHoverGroup(null)}
                    >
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
                          aria-label={tf(lang, open ? "chrome.sidebar.collapse" : "chrome.sidebar.expand", { item: item.label })}
                          aria-expanded={open}
                          aria-controls={submenuId}
                          onClick={() => toggleGroup(item.href)}
                          className={cx(
                            "absolute right-1 top-1 grid size-8 cursor-pointer place-items-center rounded-lg outline-none transition-colors",
                            active ? "text-primary" : "text-muted hover:text-foreground",
                          )}
                        >
                          <ChevronDown size={16} className={cx("transition-transform duration-200 motion-reduce:transition-none", !open && "-rotate-90")} />
                        </button>
                      </div>
                      <div id={submenuId} className={cx("grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                        <Suspense fallback={<ApiDocsSubList children={item.children} activePath={null} activePlatform={null} onNavigate={onNavigate} />}>
                          {item.href === "/docs" ? (
                            <ApiDocsSubListActive children={item.children} onNavigate={onNavigate} />
                          ) : (
                            <GenericSubListActive children={item.children} onNavigate={onNavigate} />
                          )}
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
  const lang = useLang();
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
        aria-label={t(lang, "chrome.sidebar.navMain")}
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
