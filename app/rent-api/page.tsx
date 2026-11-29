"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Check, ChevronDown, Mail, MessageCircle, Search, UserRound, Wallet, Zap } from "lucide-react";
import HeroCarousel, { API_SLIDES } from "../components/HeroCarousel";
import { API_FAQ, API_PLATFORMS, formatVnd } from "../lib/chocode/apis";

const GROUPS = ["Tất cả", "AI Suite", "E-commerce API", "Social API"] as const;

export default function RentApiPage() {
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("Tất cả");
  const [q, setQ] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return API_PLATFORMS.filter((p) => {
      if (group !== "Tất cả" && p.group !== group) return false;
      if (!query) return true;
      return `${p.name} ${p.description}`.toLowerCase().includes(query);
    });
  }, [group, q]);

  const counts = useMemo(() => {
    const m: Record<string, number> = { "Tất cả": API_PLATFORMS.length };
    for (const g of GROUPS.slice(1)) m[g] = API_PLATFORMS.filter((p) => p.group === g).length;
    return m;
  }, []);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <HeroCarousel slides={API_SLIDES} label="Thuê API" />

      <section aria-label="Thống kê thuê API" className="chocode-card p-5 sm:p-6">
        <div className="grid gap-4 text-center sm:grid-cols-3">
          <div><p className="text-[10px] font-black uppercase tracking-[.16em] text-[var(--muted)]">API đang bán</p><p className="mt-1 text-3xl font-black text-[var(--foreground)]">4</p></div>
          <div><p className="text-[10px] font-black uppercase tracking-[.16em] text-[var(--muted)]">Giá chỉ từ</p><p className="mt-1 text-3xl font-black text-[var(--foreground)]">199.000đ</p></div>
          <div><p className="text-[10px] font-black uppercase tracking-[.16em] text-[var(--muted)]">Gói của bạn</p><p className="mt-1 text-3xl font-black text-[var(--foreground)]">0</p></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-[var(--border-strong)] pt-4 text-sm font-bold">
          <Link href="/docs" className="inline-flex items-center gap-1.5 text-[var(--primary)] hover:underline"><BookOpen size={16} /> Tài liệu &amp; Chạy thử API</Link>
          <Link href="/account" className="inline-flex items-center gap-1.5 text-[var(--primary)] hover:underline"><Wallet size={16} /> Nạp tiền vào ví</Link>
          <span className="text-[var(--muted)]">Độ trễ trung bình 38ms • Uptime 99.9% • SLA • Zero-Log</span>
        </div>
      </section>

      <section aria-label="Danh sách API" className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo nhóm">
            {GROUPS.map((g) => (
              <button key={g} type="button" onClick={() => setGroup(g)} aria-pressed={group === g} className={`rounded-full px-3.5 py-2 text-sm font-bold transition ${group === g ? "bg-[var(--primary)] text-white shadow-[var(--elevation-card)]" : "border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:bg-[var(--background)]"}`}>
                {g} ({counts[g]})
              </button>
            ))}
          </div>
          <label className="relative block w-full lg:w-72">
            <span className="sr-only">Tìm API</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder="Tìm API" className="chocode-field !w-full !pl-9" />
          </label>
        </div>

        {list.length === 0 ? (
          <div className="chocode-card p-10 text-center text-sm font-semibold text-[var(--muted)]">Không tìm thấy API nào phù hợp.</div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {list.map((p) => (
              <article key={p.slug} className="chocode-card flex flex-col p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-black uppercase text-emerald-600">Đang bán</span>
                  <span className="rounded-full bg-[var(--primary-light)] px-2.5 py-1 text-[11px] font-black uppercase text-[var(--primary)]">{p.group}</span>
                </div>
                <h2 className="mt-3 text-xl font-black text-[var(--foreground)]">{p.name}</h2>
                <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{p.description}</p>
                <ul className="mt-3 space-y-2">
                  {p.highlights.slice(0, 3).map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm font-semibold text-[var(--foreground)]"><Check size={16} className="mt-0.5 shrink-0 text-emerald-500" strokeWidth={3} />{f}</li>
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-[var(--border-strong)] pt-4">
                  <div>
                    <p className="text-xs font-bold text-[var(--muted)]">Từ <b className="text-base font-black text-[var(--foreground)]">{formatVnd(p.fromPrice)}/tháng</b></p>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--muted)]">Có gói Free, dùng ngay với API key</p>
                  </div>
                  <Link href={`/rent-api/${p.slug}`} className="chocode-btn text-sm">Xem gói</Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section aria-label="Câu hỏi thường gặp" className="space-y-3">
        <h2 className="text-xl font-black text-[var(--foreground)]">Câu hỏi thường gặp</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {API_FAQ.map((item, i) => {
            const open = openFaq === i;
            return (
              <div key={item.q} className="chocode-card overflow-hidden">
                <button type="button" onClick={() => setOpenFaq(open ? null : i)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 p-4 text-left">
                  <span className="text-sm font-black text-[var(--foreground)]">{item.q}</span>
                  <ChevronDown size={17} className={`shrink-0 text-[var(--muted)] transition-transform ${open ? "rotate-180" : ""}`} />
                </button>
                {open && <p className="border-t border-[var(--border-strong)] px-4 py-3 text-sm leading-6 text-[var(--muted)]">{item.a}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Kênh liên hệ" className="chocode-card p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-black uppercase tracking-tight text-[var(--foreground)] sm:text-xl">
              Kênh liên hệ &amp; hỗ trợ kỹ thuật trực tiếp <span className="size-2 rounded-full bg-[var(--success)]" />
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Phản hồi nhanh 08:00 – 23:00 mỗi ngày</p>
          </div>
          <Link href="/contact" className="chocode-btn text-sm">Liên hệ ngay</Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Email hỗ trợ", value: "contact.gumballz@gmail.com", href: "mailto:contact.gumballz@gmail.com", icon: Mail, tone: "bg-sky-500/10 text-sky-500" },
            { label: "Liên hệ hỗ trợ", value: "Mở trang liên hệ", href: "/contact", icon: MessageCircle, tone: "bg-emerald-500/10 text-emerald-500" },
            { label: "Tài liệu hướng dẫn", value: "Tài liệu & chạy thử API", href: "/docs", icon: BookOpen, tone: "bg-amber-500/10 text-amber-500" },
            { label: "Tài khoản / Đơn hàng", value: "Theo dõi đơn của bạn", href: "/account", icon: UserRound, tone: "bg-violet-500/10 text-violet-500" },
          ].map(({ label, value, href, icon: Icon, tone }) => (
            <a key={label} href={href} className="group flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-3.5 transition hover:-translate-y-0.5 hover:border-[var(--border-focus)]">
              <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}><Icon size={19} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-[var(--foreground)]">{label}</span>
                <span className="block truncate text-xs text-[var(--muted)]">{value}</span>
              </span>
            </a>
          ))}
        </div>
      </section>
    </main>
  );
}
