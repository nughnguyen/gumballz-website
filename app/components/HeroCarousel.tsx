"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { ArrowRight, Bell, BookOpen, Check, ChevronLeft, ChevronRight, ClipboardCheck, Headphones, KeyRound, Mail, MessageSquare, PenLine, ShieldCheck, ShoppingBag, TrendingUp, Trophy, Wallet, Zap, Clock } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Cấu trúc theo đúng hero thật của chocode.com.vn (.hs / .hx / .hz):  */
/* 3 slide xếp chồng (grid-area 1/1), fade + scale, tự xoay 6.5s,     */
/* cột phải (.hx-art / .hz-feed) chỉ hiện từ breakpoint 1024px.       */
/* Chữ 100% GumballZ — không copy tiêu đề/subtext của Chocode.        */
/* ------------------------------------------------------------------ */

export type HeroSlide = {
  theme: "hs-blue" | "hs-violet" | "hs-sky";
  kicker: string;
  title: ReactNode;
  desc: ReactNode;
  ctaPrimary: { label: string; href: string };
  ctaSecondary: { label: string; href: string };
  points?: string[];
  cards?: ReactNode;
  art: ReactNode;
};

type Step = { icon: ReactNode; title: string; from: string; to: string; href: string };

function HxStep({ step, cls }: { step: Step; cls: string }) {
  return (
    <a className={`hx-step ${cls}`} href={step.href}>
      <span className="hx-ic">{step.icon}</span>
      <b className="hx-h">{step.title}</b>
      <span className="hx-mini">
        <span className="hx-lb">
          <span className="hx-a">{step.from}<span className="hx-dots"><i /><i /><i /></span></span>
          <span className="hx-b"><Check size={11} strokeWidth={3} />{step.to}</span>
        </span>
        <span className="hx-bar"><i /></span>
      </span>
    </a>
  );
}

function HxArt({ steps, core }: { steps: [Step, Step, Step]; core: ReactNode }) {
  return (
    <div className="hx-art" aria-hidden="true">
      <div className="hx-in">
        <HxStep step={steps[0]} cls="hx-s1" />
        <span className="hx-link hx-l1"><span className="hx-line"><i /></span><span className="hx-run"><i /></span></span>
        <HxStep step={steps[1]} cls="hx-s2" />
        <span className="hx-link hx-l2"><span className="hx-line"><i /></span><span className="hx-run"><i /></span></span>
        <HxStep step={steps[2]} cls="hx-s3" />
        <span className="hx-link hx-l3"><span className="hx-run"><i /></span></span>
        {core}
      </div>
    </div>
  );
}

function CoreShell({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="hx-core" href={href}>
      <span className="hx-halo" />
      <span className="hx-glow" />
      <span className="hx-pod"><i /><i /><i /></span>
      <span className="hx-orbit">
        <i className="hx-oy hx-o1"><span className="hx-ox"><Zap size={13} /></span></i>
        <i className="hx-oy hx-o2"><span className="hx-ox"><ShieldCheck size={13} /></span></i>
        <i className="hx-oy hx-o3"><span className="hx-ox"><Clock size={13} /></span></i>
      </span>
      {children}
    </a>
  );
}

function IconCore({ href, icon, pop, tagTop, tagMain, tagBottom, badge, tip }: { href: string; icon: ReactNode; pop: string; tagTop: string; tagMain: string; tagBottom: string; badge: string; tip: string }) {
  return (
    <CoreShell href={href}>
      <span className="hx-hero">
        <span className="hx-spin">{icon}<span className="hx-glint"><i /></span></span>
        <span className="hx-check"><Check size={14} strokeWidth={3.5} /></span>
      </span>
      <span className="hx-shock" />
      <span className="hx-pop">{pop}</span>
      <i className="hx-tw hx-tw1" /><i className="hx-tw hx-tw2" /><i className="hx-tw hx-tw3" /><i className="hx-tw hx-tw4" /><i className="hx-tw hx-tw5" />
      <span className="hx-tag"><small>{tagTop}</small><b>{tagMain}</b><small>{tagBottom}</small></span>
      <span className="hx-badge"><i />{badge}</span>
      <span className="hx-tip">{tip}</span>
    </CoreShell>
  );
}

function GaugeCore({ href, rate, label, tagTop, tagMain, tagBottom, badge }: { href: string; rate: ReactNode; label: string; tagTop: string; tagMain: string; tagBottom: string; badge: string }) {
  return (
    <CoreShell href={href}>
      <svg className="hx-gauge" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="gzGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFF4B8" /><stop offset=".45" stopColor="#FFD45C" /><stop offset="1" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="92" fill="none" stroke="#fff" strokeOpacity=".38" strokeWidth="2.4" strokeDasharray=".1 6.6" strokeLinecap="round" />
        <circle cx="100" cy="100" r="77" fill="rgba(20,6,50,.35)" stroke="#fff" strokeOpacity=".13" strokeWidth="13" />
        <circle className="hx-arc" cx="100" cy="100" r="77" fill="none" stroke="url(#gzGold)" strokeWidth="13" strokeLinecap="round" pathLength={100} strokeDasharray="100" transform="rotate(-90 100 100)" />
      </svg>
      <span className="hx-rc">
        <span className="hx-rc-ic"><TrendingUp size={26} /></span>
        <b className="hx-rate">{rate}</b>
        <span className="hx-rl">{label}</span>
      </span>
      <span className="hx-shock" />
      <i className="hx-tw hx-tw1" /><i className="hx-tw hx-tw2" /><i className="hx-tw hx-tw3" /><i className="hx-tw hx-tw4" /><i className="hx-tw hx-tw5" />
      <span className="hx-tag"><small>{tagTop}</small><b>{tagMain}</b><small>{tagBottom}</small></span>
      <span className="hx-badge"><i />{badge}</span>
    </CoreShell>
  );
}

function ChatFeed({ title, sub, msgs }: { title: string; sub: string; msgs: { icon: ReactNode; b: string; s: string }[] }) {
  return (
    <div className="hz-art" aria-hidden="true">
      <div className="hz-feed">
        <span className="hz-fh">
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-[var(--primary)] text-[11px] font-black text-white shadow-sm">GZ</span>
          <span><b>{title}</b><small><i />{sub}</small></span>
          <Bell className="hz-bell" size={20} />
        </span>
        <span className="hz-msgs">
          {msgs.map((m, i) => (
            <span key={i} className={`hz-msg hz-m${i + 1}`}>
              <span className="hz-ic">{m.icon}</span>
              <span><b>{m.b}</b><small>{m.s}</small></span>
            </span>
          ))}
        </span>
        <span className="hz-fb">
          <span className="hz-fa">Đang phản hồi<span className="hx-dots"><i /><i /><i /></span></span>
          <span className="hz-fz">Nhắn kèm mã đơn hoặc key…</span>
        </span>
      </div>
    </div>
  );
}

function HzCards({ items }: { items: { icon: ReactNode; small: string; b: string; href: string; on?: boolean }[] }) {
  return (
    <ul className="hs-in hz-cards" style={{ "--d": "0.34s" } as CSSProperties}>
      {items.map((c, i) => (
        <li key={i}>
          <a className="hz-card" href={c.href}>
            <span className="hz-ic">{c.icon}</span>
            <span><small className={c.on ? "is-on" : ""}>{c.small}</small><b>{c.b}</b></span>
          </a>
        </li>
      ))}
    </ul>
  );
}

export const HOME_SLIDES: HeroSlide[] = [
  {
    theme: "hs-blue",
    kicker: "GumballZ Hub • Thuê API",
    title: <>Thuê API &amp; Coiz,<br /><em>kích hoạt tự động</em></>,
    desc: <>API game và Coiz thuê theo tháng, thanh toán bằng số dư ví và nhận key kích hoạt tự động chỉ sau vài giây.</>,
    ctaPrimary: { label: "Thuê API ngay", href: "/rent-api" },
    ctaSecondary: { label: "Xem bảng giá", href: "/rent-api" },
    points: ["Kích hoạt tự động", "Tài liệu hướng dẫn đủ", "Hoạt động ổn định 24/7"],
    art: (
      <HxArt
        steps={[
          { icon: <Wallet size={19} />, title: "Nạp tiền vào ví", from: "Chờ chuyển khoản", to: "Đã cộng vào ví", href: "/account" },
          { icon: <KeyRound size={19} />, title: "Kích hoạt API Key", from: "Đang kích hoạt gói", to: "Đã cấp API Key", href: "/rent-api" },
          { icon: <Zap size={19} />, title: "Gọi API tốc độ cao", from: "Đang gửi request", to: "Phản hồi 200 OK", href: "/rent-api" },
        ]}
        core={<IconCore href="/rent-api" icon={<KeyRound size={58} />} pop="Đã kích hoạt API Key" tagTop="Kích hoạt" tagMain="Tự động" tagBottom="ngay" badge="Tự động 24/7" tip="Xem gói thuê API →" />}
      />
    ),
  },
  {
    theme: "hs-violet",
    kicker: "GumballZ Hub • Sản phẩm số",
    title: <>Đồ số xịn.<br /><em>Giao nhanh.</em></>,
    desc: <>Tìm tool, key bản quyền và Coiz tại một nơi. Chọn sản phẩm, xem rõ giá và trạng thái trước khi mua.</>,
    ctaPrimary: { label: "Đặt đơn dịch vụ", href: "/orders/new" },
    ctaSecondary: { label: "Kho sản phẩm số", href: "/store" },
    points: ["Giao nhanh", "Giá rõ ràng", "Hỗ trợ nhanh"],
    art: (
      <HxArt
        steps={[
          { icon: <ShoppingBag size={19} />, title: "Chọn sản phẩm", from: "Đang khởi tạo", to: "Đã chọn sản phẩm", href: "/store" },
          { icon: <Wallet size={19} />, title: "Thanh toán số dư ví", from: "Đang xác nhận", to: "Thanh toán xong", href: "/account" },
          { icon: <ClipboardCheck size={19} />, title: "Nhận bàn giao ngay", from: "Đang đóng gói", to: "Bàn giao hoàn tất", href: "/history" },
        ]}
        core={<GaugeCore href="/store" rate={<>99.9<small>%</small></>} label="Uptime hệ thống" tagTop="Hỗ trợ" tagMain="24/7" tagBottom="Kỹ thuật" badge="Bảo hành uy tín" />}
      />
    ),
  },
  {
    theme: "hs-sky",
    kicker: "GumballZ Hub • Hỗ trợ khách hàng",
    title: <>Kẹt ở đâu,<br /><em>hỏi ở đó.</em></>,
    desc: <>Tài liệu hướng dẫn sẵn có cho từng sản phẩm, và đội ngũ hỗ trợ qua email cùng trang liên hệ.</>,
    ctaPrimary: { label: "Liên hệ hỗ trợ", href: "/contact" },
    ctaSecondary: { label: "Xem tài liệu", href: "/docs" },
    cards: (
      <HzCards
        items={[
          { icon: <Mail size={14} />, small: "Hỗ trợ", b: "Email hỗ trợ", href: "/contact", on: true },
          { icon: <Headphones size={14} />, small: "Nhanh nhất", b: "Liên hệ ngay", href: "/contact" },
          { icon: <BookOpen size={14} />, small: "Tài liệu", b: "Xem hướng dẫn", href: "/docs" },
        ]}
      />
    ),
    art: (
      <ChatFeed
        title="Cộng đồng GumballZ"
        sub="Kênh hỗ trợ chính thức"
        msgs={[
          { icon: <ShoppingBag size={13} />, b: "Tool, key & Coiz tại GumballZ", s: "Giao nhanh trong tài khoản" },
          { icon: <BookOpen size={13} />, b: "Tài liệu hướng dẫn đầy đủ", s: "Cài đặt, kích hoạt key, nạp Coiz" },
          { icon: <Headphones size={13} />, b: "Hỗ trợ kỹ thuật trực tiếp", s: "Giải đáp & xử lý sự cố nhanh chóng" },
        ]}
      />
    ),
  },
];

export const FORUM_SLIDES: HeroSlide[] = [
  {
    theme: "hs-blue",
    kicker: "GumballZ Hub • Cộng đồng",
    title: <>Cộng đồng Tool, Key &amp;<br /><em>tài khoản game</em></>,
    desc: <>Trao đổi kinh nghiệm dùng tool, key bản quyền, Coiz và tài khoản game cùng cộng đồng GumballZ.</>,
    ctaPrimary: { label: "Xem tài liệu", href: "/docs" },
    ctaSecondary: { label: "Liên hệ hỗ trợ", href: "/contact" },
    points: ["Chia sẻ kinh nghiệm", "Hỏi đáp nhanh", "Cộng đồng thân thiện"],
    art: (
      <HxArt
        steps={[
          { icon: <PenLine size={19} />, title: "Viết bài thảo luận", from: "Đang soạn thảo", to: "Đã đăng bài", href: "/forum" },
          { icon: <MessageSquare size={19} />, title: "Nhận bình luận", from: "Đang chờ phản hồi", to: "Cộng đồng đã trả lời", href: "/forum" },
          { icon: <Trophy size={19} />, title: "Tích lũy uy tín", from: "Đang tích điểm", to: "Lên hạng thành viên", href: "/forum" },
        ]}
        core={<IconCore href="/forum" icon={<MessageSquare size={58} />} pop="Cộng đồng GumballZ" tagTop="Diễn đàn" tagMain="GumballZ" tagBottom="mở cửa" badge="Mọi thành viên" tip="Xem tài liệu →" />}
      />
    ),
  },
  {
    theme: "hs-violet",
    kicker: "GumballZ Hub • Chia sẻ",
    title: <>Chia sẻ tool, script &amp;<br /><em>mẹo hay mỗi ngày</em></>,
    desc: <>Mẹo dùng tool, script hữu ích và kinh nghiệm mua key, Coiz an toàn do cộng đồng đóng góp.</>,
    ctaPrimary: { label: "Xem bài viết", href: "/forum" },
    ctaSecondary: { label: "Mở cửa hàng", href: "/store" },
    points: ["Bài viết mỗi ngày", "Mẹo thực chiến", "An toàn khi mua"],
    art: (
      <HxArt
        steps={[
          { icon: <BookOpen size={19} />, title: "Đọc bài chia sẻ", from: "Đang tải bài viết", to: "Đã lưu vào mục hay", href: "/forum" },
          { icon: <PenLine size={19} />, title: "Đóng góp mẹo hay", from: "Đang viết bài", to: "Đã chia sẻ", href: "/forum" },
          { icon: <ShieldCheck size={19} />, title: "Mua bán an toàn", from: "Đang kiểm tra", to: "Đã xác minh người bán", href: "/store" },
        ]}
        core={<GaugeCore href="/forum" rate={<>100<small>%</small></>} label="Miễn phí tham gia" tagTop="Hỗ trợ" tagMain="24/7" tagBottom="Kỹ thuật" badge="Cộng đồng GumballZ" />}
      />
    ),
  },
  {
    theme: "hs-sky",
    kicker: "GumballZ Hub • Hỗ trợ",
    title: <>Hỏi đáp &amp;<br /><em>hỗ trợ kỹ thuật nhanh</em></>,
    desc: <>Gặp lỗi khi cài tool, kích hoạt key hay nạp Coiz? Đặt câu hỏi, cộng đồng và đội ngũ hỗ trợ sẽ trả lời.</>,
    ctaPrimary: { label: "Đặt câu hỏi", href: "/contact" },
    ctaSecondary: { label: "Xem tài liệu", href: "/docs" },
    cards: (
      <HzCards
        items={[
          { icon: <Mail size={14} />, small: "Hỗ trợ", b: "Email hỗ trợ", href: "/contact", on: true },
          { icon: <BookOpen size={14} />, small: "Tài liệu", b: "Xem hướng dẫn", href: "/docs" },
          { icon: <MessageSquare size={14} />, small: "Cộng đồng", b: "Xem diễn đàn", href: "/forum" },
        ]}
      />
    ),
    art: (
      <ChatFeed
        title="Cộng đồng GumballZ"
        sub="Kênh hỗ trợ chính thức"
        msgs={[
          { icon: <MessageSquare size={13} />, b: "Hỏi đáp về tool & key", s: "Cộng đồng trả lời nhanh" },
          { icon: <ShieldCheck size={13} />, b: "Mẹo mua Coiz an toàn", s: "Kiểm tra kỹ trước khi mua" },
          { icon: <BookOpen size={13} />, b: "Hướng dẫn kích hoạt key", s: "Từng bước có hình minh họa" },
        ]}
      />
    ),
  },
];

export default function HeroCarousel({ slides = HOME_SLIDES, label = "Giới thiệu GumballZ Hub" }: { slides?: HeroSlide[]; label?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % slides.length), 6500);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  const slide = slides[index];
  const isLight = slide.theme === "hs-sky";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`hs ${isLight ? "is-sky" : ""}`}
    >
      {slides.map((s, i) => {
        const TitleTag = i === 0 ? "h1" : "h2";
        return (
          <div key={i} className={`hs-slide ${s.theme} ${i === index ? "is-on" : ""}`} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${slides.length}`} aria-hidden={i !== index}>
            <div className="hs-grid" aria-hidden="true" />
            <div className="hs-orb hs-orb-a" aria-hidden="true" />
            <div className="hs-orb hs-orb-b" aria-hidden="true" />
            <div className="hs-body">
              <p className="hs-in hs-kicker" style={{ "--d": "0.05s" } as CSSProperties}>
                <span />{s.kicker}
              </p>
              <TitleTag className="hs-in hs-title" style={{ "--d": "0.12s" } as CSSProperties}>{s.title}</TitleTag>
              <p className="hs-in hs-text" style={{ "--d": "0.2s" } as CSSProperties}>{s.desc}</p>
              <div className="hs-in hs-ctas" style={{ "--d": "0.28s" } as CSSProperties}>
                <Link href={s.ctaPrimary.href} className="hs-cta">{s.ctaPrimary.label} <ArrowRight size={14} /></Link>
                <Link href={s.ctaSecondary.href} className="hs-alt">{s.ctaSecondary.label}</Link>
              </div>
              {s.points && (
                <ul className="hs-in hs-points" style={{ "--d": "0.34s" } as CSSProperties}>
                  {s.points.map((p) => (
                    <li key={p}><span><Check size={11} strokeWidth={3.5} /></span>{p}</li>
                  ))}
                </ul>
              )}
              {s.cards}
            </div>
            {s.art}
          </div>
        );
      })}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] flex items-end justify-between gap-3 px-4 pb-2.5 sm:px-[22px] lg:px-6">
        <div className="pointer-events-auto flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="hs-dots flex shrink-0 items-center gap-1.5" role="tablist" aria-label="Chọn cảnh">
            {slides.map((s, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === index} aria-label={`Cảnh ${i + 1}`} onClick={() => setIndex(i)} className={`hs-dot ${i === index ? "is-on" : ""} ${i === index && paused ? "is-paused" : ""}`}><i /></button>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {slides.map((s, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === index} onClick={() => setIndex(i)} className={`h-6 rounded-full px-2 text-[10px] font-bold transition sm:h-7 sm:px-2.5 sm:text-[11px] ${i === index ? (isLight ? "bg-[var(--primary)] text-white" : "bg-white text-[#0b2a6b]") : (isLight ? "bg-black/5 text-[#0b2a6b]/70 ring-1 ring-black/10 hover:bg-black/10" : "bg-white/10 text-white/80 ring-1 ring-white/25 hover:bg-white/20 hover:text-white")}`}>Cảnh {i + 1}</button>
            ))}
          </div>
        </div>
        <div className="pointer-events-auto flex shrink-0 gap-2">
          <button type="button" aria-label="Slide trước" onClick={() => setIndex((index - 1 + slides.length) % slides.length)} className={`grid size-8 place-items-center rounded-full ring-1 transition active:scale-[0.98] sm:size-9 ${isLight ? "bg-white text-[#0b2a6b] ring-black/10 hover:bg-white/80" : "bg-white/10 text-white ring-white/30 hover:bg-white/20"}`}><ChevronLeft size={18} /></button>
          <button type="button" aria-label="Slide sau" onClick={() => setIndex((index + 1) % slides.length)} className={`grid size-8 place-items-center rounded-full ring-1 transition active:scale-[0.98] sm:size-9 ${isLight ? "bg-white text-[#0b2a6b] ring-black/10 hover:bg-white/80" : "bg-white/10 text-white ring-white/30 hover:bg-white/20"}`}><ChevronRight size={18} /></button>
        </div>
      </div>
    </section>
  );
}
