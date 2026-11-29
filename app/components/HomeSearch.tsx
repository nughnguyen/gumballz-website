"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Box, Coins, Gamepad2, KeyRound, Search, Search as SearchIcon } from "lucide-react";

const chips = [
  { label: "Tool / Script", href: "/store?category=tool", icon: Box, color: "text-sky-400 bg-sky-400/10" },
  { label: "Key bản quyền", href: "/keys", icon: KeyRound, color: "text-emerald-400 bg-emerald-400/10" },
  { label: "Nạp Coiz", href: "/store/coiz", icon: Coins, color: "text-amber-400 bg-amber-400/10" },
  { label: "Tài khoản game", href: "/store/cong-dong", icon: Gamepad2, color: "text-violet-400 bg-violet-400/10" },
  { label: "Minecraft", href: "/store?q=Minecraft", icon: Bot, color: "text-rose-400 bg-rose-400/10" },
  { label: "Khác", href: "/store", icon: SearchIcon, color: "text-cyan-400 bg-cyan-400/10" },
];

export default function HomeSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    router.push(q.trim() ? `/store?q=${encodeURIComponent(q.trim())}` : "/store");
  }

  return (
    <section className="night-sky dots-bg relative overflow-hidden rounded-2xl px-5 py-10 text-center shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)] sm:px-8 sm:py-12">
      <div aria-hidden="true" className="sky-grid pointer-events-none absolute inset-0" />
      <div className="relative">
        <h2 className="text-balance text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">Bạn cần làm gì hôm nay?</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-white/70">Tìm tool, key bản quyền, Coiz hoặc tài khoản game — gõ từ khóa rồi bấm Tìm.</p>
        <form onSubmit={submit} className="mx-auto mt-6 flex max-w-2xl gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Tìm sản phẩm</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/50" size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tool, key, Coiz…" className="h-12 w-full rounded-xl border border-white/20 bg-white/10 pl-11 pr-4 text-sm text-white placeholder:text-white/50 backdrop-blur transition focus:border-white/50 focus:outline-none" />
          </label>
          <button type="submit" className="h-12 shrink-0 rounded-xl bg-[var(--primary)] px-5 text-sm font-bold text-white transition hover:bg-[var(--primary-hover)] active:scale-[0.98]">Tìm</button>
        </form>
        <div className="mx-auto mt-5 flex max-w-2xl flex-wrap justify-center gap-2">
          {chips.map(({ label, href, icon: Icon, color }) => (
            <a key={label} href={href} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-white/85 backdrop-blur transition hover:bg-white/15 hover:text-white active:scale-[0.98]">
              <span className={`grid size-5 place-items-center rounded-md ${color}`}><Icon size={13} /></span>{label}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
