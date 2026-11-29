"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, KeyRound, Mail, Wallet, BookOpen, ShoppingBag, Headphones } from "lucide-react";

type Slide = {
  kicker: string;
  title: React.ReactNode;
  desc: string;
  ctaPrimary: { label: string; href: string };
  ctaSecondary: { label: string; href: string };
  points: string[];
  bg: string;
  card: React.ReactNode;
};

function FlowCard({ steps, tag, badge }: { steps: { icon: React.ReactNode; title: string; desc: string }[]; tag: string; badge: string }) {
  return (
    <div className="rounded-2xl bg-[var(--surface)] p-5 text-left shadow-[var(--elevation-popover)] ring-1 ring-[var(--card-ring)] sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-[.14em] text-[var(--muted)]">Quy trình mua hàng</p>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--success-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--success)]">{badge}</span>
      </div>
      <div className="mt-4 space-y-3">
        {steps.map((s, i) => (
          <div key={i} className="flex items-center gap-3 rounded-xl bg-[var(--background)] p-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--primary-light)] text-[var(--primary)]">{s.icon}</span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[var(--foreground)]"><span className="mr-1.5 text-[var(--muted)]">0{i + 1}</span>{s.title}</p>
              <p className="truncate text-xs text-[var(--muted)]">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between rounded-xl bg-[var(--primary)] px-4 py-3 text-white">
        <span className="text-sm font-bold">{tag}</span>
        <Check size={18} />
      </div>
    </div>
  );
}

const slides: Slide[] = [
  {
    kicker: "GumballZ Hub • Sản phẩm số",
    title: <>Đồ số xịn.<br />Giao nhanh.</>,
    desc: "Tìm tool, key bản quyền và Coiz tại một nơi. Chọn sản phẩm, xem rõ giá và trạng thái trước khi mua.",
    ctaPrimary: { label: "Mở cửa hàng", href: "/store" },
    ctaSecondary: { label: "Tra cứu key", href: "/keys" },
    points: ["Giao nhanh", "Giá rõ ràng", "Hỗ trợ nhanh"],
    bg: "linear-gradient(135deg,#0b1030 0%,#101a4a 55%,#2563eb 100%)",
    card: (
      <FlowCard
        badge="Bàn giao tự động"
        tag="Nhận key / tải ngay"
        steps={[
          { icon: <Wallet size={19} />, title: "Nạp ví", desc: "Nạp tiền vào ví tài khoản" },
          { icon: <ShoppingBag size={19} />, title: "Chọn sản phẩm", desc: "Tool, key hoặc Coiz" },
          { icon: <KeyRound size={19} />, title: "Nhận key / tải ngay", desc: "Giao trong tài khoản của bạn" },
        ]}
      />
    ),
  },
  {
    kicker: "GumballZ Hub • Bàn giao tự động",
    title: <>Mua xong,<br />nhận hàng ngay.</>,
    desc: "Tool, key và Coiz được bàn giao tự động sau khi thanh toán. Theo dõi trạng thái đơn ngay trong tài khoản.",
    ctaPrimary: { label: "Xem sản phẩm", href: "/store" },
    ctaSecondary: { label: "Nạp Coiz", href: "/store/coiz" },
    points: ["Tải xuống tức thì", "Theo dõi đơn", "Bảo hành uy tín"],
    bg: "linear-gradient(135deg,#e8f8ef 0%,#d3f2e2 55%,#a7e8c8 100%)",
    card: (
      <FlowCard
        badge="Đã kích hoạt"
        tag="Thanh toán xong • Đã bàn giao"
        steps={[
          { icon: <ShoppingBag size={19} />, title: "Chọn Tool / Dịch vụ", desc: "Mô tả rõ ràng từng sản phẩm" },
          { icon: <Wallet size={19} />, title: "Thanh toán số dư ví", desc: "Hoặc chuyển khoản theo mã đơn" },
          { icon: <Check size={19} />, title: "Nhận bàn giao ngay", desc: "Key / file / tài khoản trong mục Tài khoản" },
        ]}
      />
    ),
  },
  {
    kicker: "GumballZ Hub • Hỗ trợ khách hàng",
    title: <>Kẹt ở đâu,<br />hỏi ở đó.</>,
    desc: "Tài liệu hướng dẫn sẵn có cho từng sản phẩm, và đội ngũ hỗ trợ qua email cùng trang liên hệ.",
    ctaPrimary: { label: "Liên hệ hỗ trợ", href: "/contact" },
    ctaSecondary: { label: "Xem tài liệu", href: "/docs" },
    points: ["Email hỗ trợ", "Tài liệu sẵn có", "Theo dõi đơn trong tài khoản"],
    bg: "linear-gradient(135deg,#eaf2ff 0%,#dbeafe 55%,#bfdbfe 100%)",
    card: (
      <div className="rounded-2xl bg-[var(--surface)] p-5 text-left shadow-[var(--elevation-popover)] ring-1 ring-[var(--card-ring)] sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-[.14em] text-[var(--muted)]">Kênh hỗ trợ</p>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--success)]"><span className="size-1.5 rounded-full bg-[var(--success)]" />Đang tiếp nhận</span>
        </div>
        <div className="mt-4 space-y-3">
          {[
            { icon: <Mail size={18} />, title: "Email hỗ trợ", desc: "contact.gumballz@gmail.com" },
            { icon: <BookOpen size={18} />, title: "Tài liệu hướng dẫn", desc: "Cài đặt, kích hoạt key, nạp Coiz" },
            { icon: <Headphones size={18} />, title: "Tài khoản của bạn", desc: "Theo dõi đơn hàng và lịch sử mua" },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl bg-[var(--background)] p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[var(--primary-light)] text-[var(--primary)]">{s.icon}</span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--foreground)]">{s.title}</p>
                <p className="truncate text-xs text-[var(--muted)]">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    ),
  },
];

export default function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const slide = slides[index];
  const darkBg = index === 0;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Giới thiệu GumballZ Hub"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative overflow-hidden rounded-2xl shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]"
      style={{ background: slide.bg }}
    >
      <div aria-hidden="true" className="sky-grid pointer-events-none absolute inset-0 opacity-60" />
      <div key={index} className="hero-slide-in relative grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.15fr_.85fr] lg:p-12">
        <div>
          <p className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-bold uppercase tracking-[.14em] ring-1 ${darkBg ? "bg-white/10 text-white ring-white/25" : "bg-white/70 text-[#0b3d91] ring-black/5"}`}>
            <span className={`size-2 rounded-full ${darkBg ? "bg-[#7dd3fc]" : "bg-[var(--primary)]"}`} /> {slide.kicker}
          </p>
          <h1 className={`mt-6 text-balance text-5xl font-black uppercase leading-[.95] tracking-[-.04em] sm:text-6xl lg:text-7xl ${darkBg ? "text-white" : "text-[#0b3d91]"}`}>{slide.title}</h1>
          <p className={`mt-5 max-w-xl text-pretty text-base font-medium leading-7 ${darkBg ? "text-white/80" : "text-[#1e3a5f]/80"}`}>{slide.desc}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={slide.ctaPrimary.href} className="inline-flex h-12 items-center gap-2 rounded-xl bg-[var(--primary)] px-6 text-base font-bold text-white shadow-[var(--elevation-popover)] transition hover:bg-[var(--primary-hover)] active:scale-[0.98]">
              {slide.ctaPrimary.label} <ArrowRight size={18} />
            </Link>
            <Link href={slide.ctaSecondary.href} className={`inline-flex h-12 items-center gap-2 rounded-xl px-6 text-base font-bold ring-1 transition active:scale-[0.98] ${darkBg ? "bg-white/10 text-white ring-white/40 hover:bg-white/20" : "bg-white text-[#0b3d91] ring-black/10 hover:bg-white/80"}`}>
              {slide.ctaSecondary.label}
            </Link>
          </div>
          <ul className={`mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold ${darkBg ? "text-white/85" : "text-[#0b3d91]"}`}>
            {slide.points.map((p) => (
              <li key={p} className="inline-flex items-center gap-1.5"><Check size={16} strokeWidth={3} />{p}</li>
            ))}
          </ul>
        </div>
        <div className="relative">{slide.card}</div>
      </div>
      <div className="relative flex items-center justify-between gap-3 px-6 pb-5 sm:px-10 lg:px-12">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3" role="tablist" aria-label="Chọn cảnh">
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {slides.map((s, i) => (
              <button key={i} type="button" aria-label={`Chuyển tới cảnh ${i + 1}`} aria-current={i === index} onClick={() => setIndex(i)} className={`h-2 rounded-full transition-all sm:h-2.5 ${i === index ? "w-6 bg-[var(--primary)] sm:w-8" : `w-2 sm:w-2.5 ${darkBg ? "bg-white/40 hover:bg-white/70" : "bg-black/20 hover:bg-black/40"}`}`} />
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {slides.map((s, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === index} onClick={() => setIndex(i)} className={`h-6 rounded-full px-2 text-[10px] font-bold transition sm:h-7 sm:px-2.5 sm:text-[11px] ${i === index ? (darkBg ? "bg-white text-[#0b3d91]" : "bg-[var(--primary)] text-white") : (darkBg ? "bg-white/10 text-white/80 ring-1 ring-white/25 hover:bg-white/20 hover:text-white" : "bg-black/5 text-[#0b3d91]/70 ring-1 ring-black/10 hover:bg-black/10")}`}>Cảnh {i + 1}</button>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <button type="button" aria-label="Slide trước" onClick={() => setIndex((index - 1 + slides.length) % slides.length)} className={`grid size-8 place-items-center rounded-full ring-1 transition active:scale-[0.98] sm:size-9 ${darkBg ? "bg-white/10 text-white ring-white/30 hover:bg-white/20" : "bg-white text-[#0b3d91] ring-black/10 hover:bg-white/80"}`}><ChevronLeft size={18} /></button>
          <button type="button" aria-label="Slide sau" onClick={() => setIndex((index + 1) % slides.length)} className={`grid size-8 place-items-center rounded-full ring-1 transition active:scale-[0.98] sm:size-9 ${darkBg ? "bg-white/10 text-white ring-white/30 hover:bg-white/20" : "bg-white text-[#0b3d91] ring-black/10 hover:bg-white/80"}`}><ChevronRight size={18} /></button>
        </div>
      </div>
    </section>
  );
}
