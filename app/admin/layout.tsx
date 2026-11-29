"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Box, Dices, Gamepad2, LayoutDashboard, LayoutTemplate, LogOut, Menu, Package, Settings, ShieldCheck, ShoppingBag, Users, Wallet, X, KeyRound, TicketPercent, RefreshCw } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";

const links = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, group: "Quản lý" },
  { href: "/admin/orders", label: "Đơn hàng", icon: ShoppingBag, group: "Quản lý" },
  { href: "/admin/wallet", label: "Ví tiền", icon: Wallet, group: "Quản lý" },
  { href: "/admin/users", label: "Người dùng", icon: Users, group: "Quản lý" },
  { href: "/admin/products", label: "Sản phẩm", icon: Package, group: "Nội dung" },
  { href: "/admin/game-accounts", label: "Tài khoản game", icon: Gamepad2, group: "Nội dung" },
  { href: "/admin/external-accounts", label: "Danh mục acc ngoài", icon: RefreshCw, group: "Nội dung" },
  { href: "/admin/downloads", label: "Tài nguyên tải", icon: Box, group: "Nội dung" },
  { href: "/admin/vouchers", label: "Voucher", icon: TicketPercent, group: "Nội dung" },
  { href: "/admin/keys", label: "Quản lý key", icon: KeyRound, group: "Nội dung" },
  { href: "/admin/lucky-wheel", label: "Vòng quay may mắn", icon: Dices, group: "Nội dung" },
  { href: "/admin/content", label: "Nội dung CMS", icon: LayoutTemplate, group: "Nội dung" },
  { href: "/admin/settings", label: "Cài đặt", icon: Settings, group: "Hệ thống" },
];
const groups = ["Quản lý", "Nội dung", "Hệ thống"];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) { location.assign("/login?next=/admin"); return; }
      const response = await fetch("/api/admin/session", { headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: "no-store" });
      if (!response.ok) { location.assign("/account"); return; }
      const { data: userData } = await supabase.auth.getUser();
      if (active) { setEmail(userData.user?.email || ""); setReady(true); }
    })();
    return () => { active = false; };
  }, []);

  async function logout() { await supabase.auth.signOut(); location.assign("/login"); }
  const sidebar = <>
    <div className="flex h-16 shrink-0 items-center gap-2.5 border-b border-[var(--border-strong)] px-4">
      <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-lg font-black text-white shadow-[var(--elevation-card)]">G</span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[17px] font-black tracking-tight text-[var(--foreground)]">GumballZ <span className="text-[var(--primary)]">Hub</span></span>
          <span className="block text-[10px] font-bold uppercase tracking-[.18em] text-[var(--muted)]">Admin</span>
        </span>
      </Link>
      <button type="button" aria-label="Đóng menu admin" className="ml-auto grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white md:hidden" onClick={()=>setOpen(false)}><X size={18}/></button>
    </div>
    <div className="px-3 pt-3">
      <Link href="/" onClick={()=>setOpen(false)} className="flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-[var(--foreground)]/70 transition-colors hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]"><ArrowLeft size={17} className="shrink-0"/> Quay về website</Link>
    </div>
    <div className="mx-3 mt-3 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-3"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[var(--muted)]">Đang đăng nhập</p><p className="mt-1 break-all text-sm font-bold">{email}</p></div>
    <nav aria-label="Điều hướng Admin" className="flex-1 overflow-y-auto px-3 pb-4">
      {groups.map((group) => (
        <div key={group} className="mt-4 first:mt-3">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--muted)]">{group}</p>
          <ul className="space-y-0.5">
            {links.filter((item) => item.group === group).map(({href,label,icon:Icon}) => {
              const active = path === href;
              return <li key={href}>
                <Link href={href} onClick={()=>setOpen(false)} aria-current={active?"page":undefined} className={`flex h-10 items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors ${active?"bg-[var(--primary)] font-bold text-white shadow-[var(--elevation-card)]":"text-[var(--foreground)]/70 hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]"}`}>
                  <Icon size={17} className="shrink-0"/><span className="truncate">{label}</span>
                </Link>
              </li>;
            })}
          </ul>
        </div>
      ))}
    </nav>
    <div className="shrink-0 border-t border-[var(--border-strong)] p-3"><button type="button" onClick={logout} className="flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm font-medium text-[var(--foreground)]/70 transition-colors hover:bg-[var(--danger-bg)] hover:text-[var(--danger)]"><LogOut size={17} className="shrink-0"/> Đăng xuất</button></div>
  </>;

  if (!ready) return <div className="grid min-h-screen place-items-center bg-[var(--background)]"><div className="neo-card px-6 py-5 font-black">Đang xác thực phiên Admin…</div></div>;
  return <div className="admin-shell min-h-screen md:flex"><aside className="admin-sidebar sticky top-0 hidden h-screen w-64 shrink-0 flex-col self-start md:flex">{sidebar}</aside>{open&&<div className="fixed inset-0 z-[70] flex md:hidden"><button type="button" aria-label="Đóng menu" className="absolute inset-0 bg-black/40" onClick={()=>setOpen(false)}/><aside className="admin-sidebar relative flex h-full max-h-screen w-[min(19rem,85vw)] flex-col overflow-y-auto">{sidebar}</aside></div>}<div className="min-w-0 flex-1"><header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-[var(--border-strong)] bg-[var(--surface)] px-4 sm:px-6"><button type="button" aria-label="Mở menu Admin" className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white md:hidden" onClick={()=>setOpen(true)}><Menu size={19}/></button><div className="min-w-0"><p className="text-[10px] font-black tracking-widest text-[var(--muted)]">GUMBALLZ HUB / ADMIN</p><p className="truncate text-sm font-bold">{links.find(item=>item.href===path)?.label||"Chi tiết"}</p></div><span className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--success-bg)] px-2 py-1 text-[10px] font-black text-[var(--success)] sm:px-3 sm:text-xs"><ShieldCheck size={15}/> ĐÃ XÁC THỰC</span></header><main className="mx-auto max-w-[1500px] p-4 sm:p-6">{children}</main></div></div>;
}
