"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Box, Dices, Gamepad2, LayoutDashboard, LogOut, Menu, Package, Settings, ShieldCheck, ShoppingBag, Users, Wallet, X, KeyRound, TicketPercent, RefreshCw } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";

const links = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Đơn hàng", icon: ShoppingBag },
  { href: "/admin/products", label: "Sản phẩm", icon: Package },
  { href: "/admin/users", label: "Người dùng", icon: Users },
  { href: "/admin/wallet", label: "Ví tiền", icon: Wallet },
  { href: "/admin/vouchers", label: "Voucher", icon: TicketPercent },
  { href: "/admin/external-accounts", label: "Danh mục acc ngoài", icon: RefreshCw },
  { href: "/admin/downloads", label: "Tài nguyên tải", icon: Box },
  { href: "/admin/game-accounts", label: "Tài khoản game", icon: Gamepad2 },
  { href: "/admin/lucky-wheel", label: "Vòng quay may mắn", icon: Dices },
  { href: "/admin/keys", label: "Quản lý key", icon: KeyRound },
  { href: "/admin/settings", label: "Cài đặt", icon: Settings },
];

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
  const sidebar = <><div className="p-4 pb-0"><Link href="/" className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--primary-light)] px-3 text-sm font-bold text-[var(--primary)] shadow-[var(--elevation-card)] transition hover:-translate-y-px"><ArrowLeft size={16}/> Quay về website</Link></div><div className="flex items-center justify-between gap-3 px-5 py-5"><Link href="/admin" className="flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-[var(--primary)] font-black text-white shadow-[var(--elevation-card)]">G</span><span className="font-black">GumballZ <span className="text-xs">ADMIN</span></span></Link><button type="button" aria-label="Đóng menu admin" className="grid size-9 place-items-center rounded-xl bg-[var(--primary)] text-white md:hidden" onClick={()=>setOpen(false)}><X size={18}/></button></div>
    <div className="mx-4 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-3"><p className="text-[10px] font-black tracking-widest text-[var(--muted)]">ĐANG ĐĂNG NHẬP</p><p className="mt-1 break-all text-sm font-bold">{email}</p></div>
    <nav aria-label="Điều hướng Admin" className="mt-5 space-y-1 px-3">{links.map(({href,label,icon:Icon})=><Link key={href} href={href} onClick={()=>setOpen(false)} aria-current={path===href?"page":undefined} className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 text-sm font-bold transition ${path===href?"border-transparent bg-[var(--primary)] text-white shadow-[var(--elevation-card)]":"border-transparent hover:bg-[var(--item-hover)]"}`}><Icon size={18}/><span className="min-w-0 break-words">{label}</span></Link>)}</nav>
    <div className="mt-auto space-y-2 border-t border-[var(--border-strong)] p-3"><button type="button" onClick={logout} className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-bold hover:bg-[var(--danger-bg)]"><LogOut size={17}/> Đăng xuất</button></div></>;

  if (!ready) return <div className="grid min-h-screen place-items-center bg-[var(--background)]"><div className="neo-card bg-white px-6 py-5 font-black">Đang xác thực phiên Admin…</div></div>;
  return <div className="admin-shell min-h-screen md:flex"><aside className="admin-sidebar sticky top-0 hidden h-screen w-64 shrink-0 flex-col self-start md:flex">{sidebar}</aside>{open&&<div className="fixed inset-0 z-[70] flex md:hidden"><button type="button" aria-label="Đóng menu" className="absolute inset-0 bg-black/40" onClick={()=>setOpen(false)}/><aside className="admin-sidebar relative flex h-full max-h-screen w-[min(19rem,85vw)] flex-col overflow-y-auto">{sidebar}</aside></div>}<div className="min-w-0 flex-1"><header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-[var(--border-strong)] bg-[var(--surface)] px-4 sm:px-6"><button type="button" aria-label="Mở menu Admin" className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white md:hidden" onClick={()=>setOpen(true)}><Menu size={19}/></button><div className="min-w-0"><p className="text-[10px] font-black tracking-widest text-[var(--muted)]">GUMBALLZ HUB / ADMIN</p><p className="truncate text-sm font-bold">{links.find(item=>item.href===path)?.label||"Chi tiết"}</p></div><span className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-[var(--success-bg)] px-2 py-1 text-[10px] font-black text-[var(--success)] sm:px-3 sm:text-xs"><ShieldCheck size={15}/> ĐÃ XÁC THỰC</span></header><main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-9">{children}</main></div></div>;
}
