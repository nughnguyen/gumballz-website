"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { BookOpen, Coins, Dices, Gamepad2, GraduationCap, History, Home, KeyRound, MessageCircle, ShieldCheck, Store, Wallet, X } from "lucide-react";
import { useSession } from "./useSession";

const groups = [
  {
    label: "Tài khoản",
    items: [
      { label: "Trang chủ", href: "/", icon: Home },
      { label: "Cửa hàng", href: "/store", icon: Store },
      { label: "Key", href: "/keys", icon: KeyRound },
      { label: "Ví tiền", href: "/account", icon: Wallet },
    ],
  },
  {
    // Thứ tự theo nhóm KHÁM PHÁ của Chocode (Sản phẩm, Khoá học, …, Tài liệu API):
    // Tài liệu (/docs) nằm CUỐI nhóm, đúng vị trí tương đương "Tài liệu API".
    // Khoá học hiện chưa có nội dung nên trang /courses chỉ hiện trạng thái trống.
    label: "Khám phá",
    items: [
      { label: "Sản phẩm", href: "/store", icon: Store },
      { label: "Khoá học", href: "/courses", icon: GraduationCap },
      { label: "Tài khoản game", href: "/store/cong-dong", icon: Gamepad2 },
      { label: "Key", href: "/keys", icon: KeyRound },
      { label: "Nạp Coiz", href: "/store/coiz", icon: Coins },
      { label: "Vòng quay may mắn", href: "/lucky-wheel", icon: Dices },
      { label: "Tài liệu", href: "/docs", icon: BookOpen },
    ],
  },
  {
    label: "Cộng đồng",
    items: [
      { label: "Lịch sử mua", href: "/history", icon: History },
      { label: "Liên hệ", href: "/contact", icon: MessageCircle },
    ],
  },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { isAdmin } = useSession();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex h-full flex-col">
      <Link href="/" onClick={onNavigate} className="flex items-center gap-2.5 px-4 pb-4 pt-5">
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
              {group.items.map(({ label, href, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors ${
                        active
                          ? "bg-[var(--primary)] font-bold text-white shadow-[var(--elevation-card)]"
                          : "text-[var(--foreground)]/70 hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]"
                      }`}
                    >
                      <Icon size={17} className="shrink-0" />
                      <span className="truncate">{label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        {isAdmin && (
          <div className="mt-4">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--muted)]">Quản trị</p>
            <Link href="/admin" onClick={onNavigate} className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-[var(--foreground)]/70 transition-colors hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]">
              <ShieldCheck size={17} className="shrink-0" />
              <span className="truncate">Trang Admin</span>
            </Link>
          </div>
        )}
      </nav>
      <div className="mx-3 mb-4 rounded-2xl bg-[var(--surface)] p-3.5 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]">
        <p className="text-xs font-bold leading-5 text-[var(--foreground)]">Tool, key bản quyền và Coiz — xem rõ giá và trạng thái trước khi mua.</p>
        <Link href="/store" onClick={onNavigate} className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)] hover:underline">
          Mở cửa hàng →
        </Link>
      </div>
    </div>
  );
}

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <>
      {/* Desktop: fixed sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[250px] border-r border-[var(--border-strong)] bg-[var(--background)] lg:block">
        <SidebarContent />
      </aside>
      {/* Mobile: drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Đóng menu" onClick={onClose} className="fade-in absolute inset-0 bg-black/60" />
          <aside className="slide-up absolute inset-y-0 left-0 w-[280px] max-w-[85vw] border-r border-[var(--border-strong)] bg-[var(--background)] shadow-[var(--elevation-popover)]">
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
