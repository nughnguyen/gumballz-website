"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { BookOpen, Bot, ChevronDown, Coins, Dices, Gamepad2, GraduationCap, History, Home, KeyRound, MessageCircle, MessageSquare, MessagesSquare, Package, Plug, ShieldCheck, Store, Wallet, Wrench, X } from "lucide-react";
import { useSession } from "./useSession";
import { t, useLang, type Lang } from "./language";

type NavItem = { label: string; href: string; icon: React.ComponentType<{ size?: number | string; className?: string }>; children?: { label: string; href: string }[] };
type NavGroup = { label: string; items: NavItem[] };

function buildGroups(lang: Lang): NavGroup[] {
  return [
    {
      label: t(lang, "nav.account"),
      items: [
        { label: t(lang, "nav.home"), href: "/", icon: Home },
        { label: t(lang, "nav.orders"), href: "/account", icon: Package },
        { label: t(lang, "nav.purchased"), href: "/history", icon: History },
        { label: t(lang, "nav.wallet"), href: "/account", icon: Wallet },
      ],
    },
    {
      // Thứ tự theo nhóm KHÁM PHÁ của Chocode (Sản phẩm, Khoá học, Thư viện Tool, …, Tài liệu API):
      // Tài liệu (/docs) nằm CUỐI nhóm, đúng vị trí tương đương "Tài liệu API", mở rộng thành danh sách bài viết.
      // Khoá học hiện chưa có nội dung nên trang /courses chỉ hiện trạng thái trống.
      // Mỗi mục là một mục RIÊNG dẫn tới trang riêng của nó, không gộp chung.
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
          label: t(lang, "nav.docs"),
          href: "/docs",
          icon: BookOpen,
          children: [
            { label: t(lang, "docs.overview"), href: "/docs?article=overview" },
            { label: t(lang, "docs.keyActivation"), href: "/docs?article=key-activation" },
            { label: t(lang, "docs.mcInstall"), href: "/docs?article=minecraft-install" },
            { label: t(lang, "docs.mcCommands"), href: "/docs?article=minecraft-commands" },
            { label: t(lang, "docs.robloxScript"), href: "/docs?article=roblox-script" },
            { label: t(lang, "docs.all"), href: "/docs" },
          ],
        },
      ],
    },
    {
      label: t(lang, "nav.community"),
      items: [
        { label: t(lang, "nav.forum"), href: "/forum", icon: MessagesSquare },
        { label: t(lang, "nav.messages"), href: "/messages", icon: MessageSquare },
        { label: t(lang, "nav.assistant"), href: "/assistant", icon: Bot },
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

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { isAdmin } = useSession();
  const lang = useLang();
  const groups = buildGroups(lang);
  const [docsOpen, setDocsOpen] = useState(true);
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex h-full flex-col">
      <Link href="/" onClick={onNavigate} className="flex h-16 shrink-0 items-center gap-2.5 border-b border-[var(--border-strong)] px-4">
        <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]">
          <Image src="/logo.png" alt="GumballZ Hub" fill sizes="40px" className="object-cover" />
        </span>
        <span className="min-w-0 leading-tight">
          <span translate="no" className="block truncate text-[17px] font-black tracking-tight text-[var(--foreground)]">
            GumballZ <span className="text-[var(--primary)]">Hub</span>
          </span>
          <span className="block text-[10px] font-bold uppercase tracking-[.18em] text-[var(--muted)]">Digital Goods</span>
        </span>
      </Link>
      <nav aria-label="Điều hướng chính" className="flex-1 overflow-y-auto px-3 pb-4">
        {groups.map((group) => (
          <div key={group.label} className="mt-4 first:mt-1">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--muted)]">{group.label}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                if (item.children) {
                  return (
                    <li key={item.label}>
                      <div
                        className={`flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors ${
                          active
                            ? "bg-[var(--primary)] font-bold text-white shadow-[var(--elevation-card)]"
                            : "text-[var(--foreground)]/70 hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]"
                        }`}
                      >
                        <Link href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined} className="flex min-w-0 flex-1 items-center gap-2.5">
                          <Icon size={17} className="shrink-0" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                        <button
                          type="button"
                          aria-label={docsOpen ? "Thu gọn tài liệu" : "Mở rộng tài liệu"}
                          aria-expanded={docsOpen}
                          onClick={() => setDocsOpen(!docsOpen)}
                          className="grid size-6 shrink-0 place-items-center rounded-md transition hover:bg-black/10 dark:hover:bg-white/10"
                        >
                          <ChevronDown size={15} className={`transition-transform ${docsOpen ? "" : "-rotate-90"}`} />
                        </button>
                      </div>
                      {docsOpen && (
                        <ul className="ml-[26px] mt-0.5 space-y-0.5 border-l border-[var(--border-strong)] pl-3">
                          {item.children.map((sub) => (
                            <li key={sub.href}>
                              <Link href={sub.href} onClick={onNavigate} className="block truncate rounded-lg px-2 py-1.5 text-[13px] font-medium text-[var(--foreground)]/65 transition-colors hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]">
                                {sub.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                }
                return (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors ${
                        active
                          ? "bg-[var(--primary)] font-bold text-white shadow-[var(--elevation-card)]"
                          : "text-[var(--foreground)]/70 hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      <Icon size={17} className="shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {isAdmin && (
          <div className="mt-4">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--muted)]">{t(lang, "nav.admin")}</p>
            <Link href="/admin" onClick={onNavigate} className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-[var(--foreground)]/70 transition-colors hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]">
              <ShieldCheck size={17} className="shrink-0" />
              <span className="truncate">{t(lang, "nav.adminPage")}</span>
            </Link>
          </div>
        )}
      </nav>
      <div className="mx-3 mb-4 rounded-2xl bg-[var(--surface)] p-3.5 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]">
        <p className="text-xs font-bold leading-5 text-[var(--foreground)]">{t(lang, "sidebar.promo")}</p>
        <Link href="/store" onClick={onNavigate} className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)] hover:underline">
          {t(lang, "sidebar.openStore")}
        </Link>
      </div>
    </div>
  );
}

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {/* Desktop: fixed sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-[var(--border-strong)] bg-[var(--background)] lg:block">
        <SidebarContent />
      </aside>
      {/* Mobile: drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Đóng menu" onClick={onClose} className="fade-in absolute inset-0 bg-black/60" />
          <aside className="slide-up absolute inset-y-0 left-0 w-64 max-w-[calc(100vw-56px)] border-r border-[var(--border-strong)] bg-[var(--background)] shadow-[var(--elevation-popover)]">
            <button type="button" aria-label="Đóng menu" onClick={onClose} className="absolute right-3 top-4 grid size-9 place-items-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)]">
              <X size={18} />
            </button>
            <SidebarContent onNavigate={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}
