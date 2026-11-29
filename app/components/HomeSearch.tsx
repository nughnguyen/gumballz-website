"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bot, Box, Globe, Search, Search as SearchIcon, Wrench, Zap } from "lucide-react";

const chips = [
  { label: "Tool / Script", href: "/orders/new", icon: Box, color: "text-emerald-500 bg-emerald-500/10" },
  { label: "Website / Web App", href: "/orders/new", icon: Globe, color: "text-sky-500 bg-sky-500/10" },
  { label: "MMO Tool", href: "/orders/new", icon: Wrench, color: "text-amber-500 bg-amber-500/10" },
  { label: "Bot (Chat/Discord)", href: "/orders/new", icon: Bot, color: "text-violet-500 bg-violet-500/10" },
  { label: "Automation", href: "/orders/new", icon: Zap, color: "text-rose-500 bg-rose-500/10" },
  { label: "Khác", href: "/orders/new", icon: SearchIcon, color: "text-cyan-500 bg-cyan-500/10" },
];

export default function HomeSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    router.push(q.trim() ? `/store?q=${encodeURIComponent(q.trim())}` : "/store");
  }

  return (
    <section className="night-sky relative overflow-hidden rounded-2xl px-5 py-6 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)] sm:px-6">
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="night-stars absolute inset-0" />
        <div className="night-stars night-stars-far absolute inset-0" />
        <span className="meteor" style={{ left: "12%", animationDelay: "0s", animationDuration: "6.5s" }} />
        <span className="meteor" style={{ left: "28%", animationDelay: "2.4s", animationDuration: "8s" }} />
        <span className="meteor" style={{ left: "44%", animationDelay: "5.1s", animationDuration: "7s" }} />
        <span className="meteor" style={{ left: "58%", animationDelay: "1.2s", animationDuration: "9s" }} />
        <span className="meteor" style={{ left: "72%", animationDelay: "3.8s", animationDuration: "6s" }} />
        <span className="meteor" style={{ left: "86%", animationDelay: "6.6s", animationDuration: "7.5s" }} />
        <span className="meteor" style={{ left: "97%", animationDelay: "4.4s", animationDuration: "8.5s" }} />
      </div>
      <div className="relative">
        <h2 className="text-shine w-fit text-balance text-lg font-semibold">Bạn cần làm gì hôm nay?</h2>
        <form role="search" onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Tìm sản phẩm, tool, khoá học</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/50" size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Tìm sản phẩm, tool, khoá học" className="h-11 w-full rounded-xl border border-white/20 bg-white/10 pl-10 pr-3 text-base text-white outline-none transition-shadow placeholder:text-white/50 focus:border-white/50 focus:ring-2 focus:ring-white/30 md:h-10 md:text-sm" />
          </label>
          <button type="submit" className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl bg-[var(--primary)] px-4 text-sm font-bold text-white transition hover:bg-[var(--primary-hover)] active:scale-[0.98] md:h-10">Tìm</button>
        </form>
        {/* QUIRK CỐ TÌNH SAO CHÉP TỪ CHOCODE (quan sát thật 29/11, đã đăng nhập):
            khối "Bạn cần làm gì hôm nay?" bên họ vẫn hiện dòng mời đăng nhập +
            nút "Đăng nhập" DÙ NGƯỜI DÙNG ĐÃ ĐĂNG NHẬP (lỗi hiển thị bên họ).
            Dòng này hiện CẢ khi chưa đăng nhập (lúc đó là CTA đúng) lẫn khi đã
            đăng nhập (lúc đó là quirk). Giữ y hệt cho tới khi coordinator/parent
            quyết bỏ quirk — khi đó thay bằng dòng trạng thái đơn theo phiên. */}
        <p className="mt-3 text-sm text-white/75">
          Đăng nhập để đặt đơn và theo dõi đơn hàng của bạn.{" "}
          <Link href="/login" className="font-bold text-white underline underline-offset-2">Đăng nhập</Link>
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {chips.map(({ label, href, icon: Icon, color }) => (
            <a key={label} href={href} className="group flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/5 p-2 text-white/85 outline-none backdrop-blur transition-colors hover:bg-white/15 hover:text-white">
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${color}`}><Icon size={16} className="transition-transform duration-200 group-hover:scale-110" /></span>
              <span className="min-w-0 truncate text-sm font-medium">{label}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
