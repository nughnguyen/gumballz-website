"use client";

import Link from "next/link";
import { Fragment, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { fetchCmsSettings, type CmsHeroSlide as BaseCmsHeroSlide } from "@/app/lib/cms";
import { t, tf, useLang } from "./language";
import { ArrowRight, Bell, BookOpen, Check, Headphones, Mail, MessageSquare, PenLine, ShieldCheck, ShoppingBag, Trophy, Zap, Clock } from "lucide-react";

/* ------------------------------------------------------------------ */
/* Cấu trúc theo đúng hero thật của chocode.com.vn (.hs / .hx / .hz):  */
/* 3 slide xếp chồng (grid-area 1/1), fade + scale, tự xoay 6.5s,     */
/* cột phải (.hx-art / .hz-feed) chỉ hiện từ breakpoint 1024px.       */
/* Tiêu đề trang chủ lấy đúng tiêu đề thật của Chocode, chỉ đổi tên    */
/* thương hiệu ChoCode → GumballZ (theo ý user 29/11: giống 100%,     */
/* khác mỗi cái tên). Mô tả/nút bấm vẫn là nội dung GumballZ thật.    */
/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/* Slide CMS (serializable — lưu được JSONB) + slide legacy (ReactNode, */
/* vd. STORE_SLIDES ở /store, chưa chuyển sang dữ liệu). Component     */
/* chấp nhận cả hai; slide CMS render từ dữ liệu + preset art bên dưới.*/
/* ------------------------------------------------------------------ */

export type HeroArtKey = "coin" | "steps" | "gauge" | "none";
export type HeroArtSet = "home" | "api" | "forum";

// Theme gồm 3 theme gốc (trang chủ: hs-blue/hs-violet/hs-sky) + 3 theme mới
// chỉ cho carousel /store (hs-amber/hs-rose/hs-emerald). Type dùng chung với
// app/lib/cms.ts — lib đã có đủ 6 theme (coordinator gộp lúc cuối).
export type CmsHeroSlide = BaseCmsHeroSlide;

export type LegacyHeroSlide = {
  // Cùng 6 theme như CmsHeroSlide để Agent 5 migrate STORE_SLIDES không gãy type.
  theme: "hs-blue" | "hs-violet" | "hs-sky" | "hs-amber" | "hs-rose" | "hs-emerald";
  kicker: string;
  title: ReactNode;
  price?: ReactNode;
  desc: ReactNode;
  ctaPrimary: { label: string; href: string };
  ctaSecondary: { label: string; href: string };
  points?: string[];
  cards?: ReactNode;
  art: ReactNode;
};

export type HeroSlide = CmsHeroSlide | LegacyHeroSlide;

// Quy ước render text thuần (giữ đúng JSX cũ): title dùng "\n" ngắt dòng,
// các dòng sau render trong <em>; price/desc dùng **...** cho phần <b>
// (vd. price "Giá từ **199.000đ/tháng.**").

function isCta(v: unknown): v is { label: string; href: string } {
  return !!v && typeof v === "object" && typeof (v as Record<string, unknown>).label === "string" && typeof (v as Record<string, unknown>).href === "string";
}

const HERO_ART_KEYS: HeroArtKey[] = ["coin", "steps", "gauge", "none"];

function isCmsHeroSlide(v: unknown): v is CmsHeroSlide {
  if (!v || typeof v !== "object") return false;
  const s = v as Record<string, unknown>;
  if (s.theme !== "hs-blue" && s.theme !== "hs-violet" && s.theme !== "hs-sky" && s.theme !== "hs-amber" && s.theme !== "hs-rose" && s.theme !== "hs-emerald") return false;
  if (typeof s.kicker !== "string" || typeof s.title !== "string" || typeof s.desc !== "string") return false;
  if (!isCta(s.ctaPrimary) || !isCta(s.ctaSecondary)) return false;
  if (s.art !== undefined && !HERO_ART_KEYS.includes(s.art as HeroArtKey)) return false;
  if (s.price !== undefined && typeof s.price !== "string") return false;
  if (s.points !== undefined && (!Array.isArray(s.points) || !s.points.every((p) => typeof p === "string"))) return false;
  if (s.buttonFx !== undefined && typeof s.buttonFx !== "string") return false;
  if (s.thumbUrl !== undefined && typeof s.thumbUrl !== "string") return false;
  if (s.icon !== undefined && typeof s.icon !== "string") return false;
  return true;
}

function parseCmsSlides(value: unknown): CmsHeroSlide[] | null {
  // Giá trị CMS thật là { slides: [...] } (theo app/lib/cms.ts); mảng trần chỉ để dự phòng.
  const arr = Array.isArray(value) ? value : (value && typeof value === "object" ? (value as Record<string, unknown>).slides : undefined);
  if (!Array.isArray(arr) || arr.length === 0) return null;
  const slides = arr.filter(isCmsHeroSlide).map((s) => ({ ...s, art: s.art ?? "none" }));
  return slides.length > 0 ? slides : null;
}

/** Title CMS: dòng đầu text thuần, các dòng sau (sau "\n") trong <em>. */
function renderTitle(title: string) {
  const lines = title.split("\n");
  return (
    <>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {i === 0 ? line : <em>{line}</em>}
        </Fragment>
      ))}
    </>
  );
}

/** Text thuần với **...** → <b>; không có ** thì render đúng chuỗi gốc. */
function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((p, i) => {
        const m = /^\*\*(.+)\*\*$/.exec(p);
        return m ? <b key={i}>{m[1]}</b> : <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

function setFromPathname(pathname: string | null): HeroArtSet {
  if (pathname?.startsWith("/rent-api")) return "api";
  if (pathname?.startsWith("/forum")) return "forum";
  return "home";
}

const CMS_KEY_BY_SET: Record<HeroArtSet, "cms_hero" | "cms_hero_api" | "cms_hero_forum"> = {
  home: "cms_hero",
  api: "cms_hero_api",
  forum: "cms_hero_forum",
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
        <span className="hx-link hx-l1"><span className="hx-line"><i /></span><span className="hx-run"><i><img src="/icons/hero/coin.svg" width="20" height="20" decoding="async" alt="" /></i></span></span>
        <HxStep step={steps[1]} cls="hx-s2" />
        <span className="hx-link hx-l2"><span className="hx-line"><i /></span><span className="hx-run"><i><img src="/icons/hero/coin.svg" width="20" height="20" decoding="async" alt="" /></i></span></span>
        <HxStep step={steps[2]} cls="hx-s3" />
        <span className="hx-link hx-l3"><span className="hx-run"><i><img src="/icons/hero/coin.svg" width="20" height="20" decoding="async" alt="" /></i></span></span>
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
        <i className="hx-oy hx-o1"><span className="hx-ox"><img src="/icons/hero/coin.svg" width="34" height="34" decoding="async" alt="" /></span></i>
        <i className="hx-oy hx-o2"><span className="hx-ox"><img src="/icons/hero/key.svg" width="34" height="34" decoding="async" alt="" /></span></i>
        <i className="hx-oy hx-o3"><span className="hx-ox"><img src="/icons/hero/coin.svg" width="34" height="34" decoding="async" alt="" /></span></i>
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
        <span className="hx-rc-ic"><img src="/icons/hero/chart-increasing.svg" width="34" height="34" decoding="async" alt="" /></span>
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

function ChatFeed({ title, sub, msgs, footA = "Đang phản hồi", footB = "Nhắn kèm mã đơn hoặc API Key…" }: { title: string; sub: string; msgs: { icon: ReactNode; b: string; s: string }[]; footA?: string; footB?: string }) {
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
          <span className="hz-fa">{footA}<span className="hx-dots"><i /><i /><i /></span></span>
          <span className="hz-fz">{footB}</span>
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

const HOME_SLIDES_LEGACY: LegacyHeroSlide[] = [
  {
    theme: "hs-blue",
    kicker: "GumballZ • Cho thuê API TMĐT",
    title: <>Cho thuê API Shopee, TikTok,<br /><em>tự động 24/7</em></>,
    price: <>Giá từ <b>199.000đ/tháng.</b></>,
    desc: <>Thuê API thương mại điện tử theo tháng, trả bằng số dư ví, gói kích hoạt tự động trên API key sau vài giây.</>,
    ctaPrimary: { label: "Thuê API ngay", href: "/rent-api" },
    ctaSecondary: { label: "Xem bảng giá", href: "/rent-api" },
    points: ["Kích hoạt tự động", "RESTful tài liệu đủ", "Uptime 99.9% ổn định"],
    art: (
      <HxArt
        steps={[
          { icon: <img src="/icons/hero/money-bag.svg" width="34" height="34" decoding="async" alt="" />, title: "Nạp tiền vào ví", from: "Chờ chuyển khoản", to: "Đã cộng vào ví", href: "/account" },
          { icon: <img src="/icons/hero/key.svg" width="34" height="34" decoding="async" alt="" />, title: "Kích hoạt API Key", from: "Đang kích hoạt gói", to: "Đã cấp API Key", href: "/rent-api" },
          { icon: <img src="/icons/hero/laptop.svg" width="34" height="34" decoding="async" alt="" />, title: "Gọi API tốc độ cao", from: "Đang gửi request", to: "Phản hồi 200 OK", href: "/rent-api" },
        ]}
        core={<IconCore href="/rent-api" icon={<svg className="hx-coin" viewBox="0 0 200 200">
            <defs>
              <linearGradient id="hxcFace" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#FFF3B0" /><stop offset=".32" stopColor="#FFD54A" /><stop offset=".7" stopColor="#FFAE1A" /><stop offset="1" stopColor="#E5850A" />
              </linearGradient>
              <linearGradient id="hxcEdge" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#E58A00" /><stop offset="1" stopColor="#8A4300" />
              </linearGradient>
              <linearGradient id="hxcRim" x1="1" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="#FFF6CC" /><stop offset=".5" stopColor="#F7B52C" /><stop offset="1" stopColor="#B86200" />
              </linearGradient>
              <linearGradient id="hxcInk" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#8F3F00" /><stop offset="1" stopColor="#5C2600" />
              </linearGradient>
            </defs>
            <circle cx="100" cy="104" r="80" fill="url(#hxcEdge)" />
            <path d="M20 94v10a80 80 0 0 0 160 0V94" fill="none" stroke="#FFD27A" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="2 5" />
            <circle cx="100" cy="94" r="80" fill="url(#hxcFace)" />
            <circle cx="100" cy="94" r="79" fill="none" stroke="#FFF7D6" strokeOpacity=".8" strokeWidth="2" />
            <circle cx="100" cy="94" r="72" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2.6" strokeDasharray=".1 7.4" strokeLinecap="round" />
            <circle cx="100" cy="94" r="63" fill="none" stroke="url(#hxcRim)" strokeWidth="7" />
            <path d="M78 76 L60 94 L78 112 M122 76 L140 94 L122 112 M107 71 L93 117" fill="none" stroke="#FFF4C4" strokeOpacity=".75" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 3)" />
            <path d="M78 76 L60 94 L78 112 M122 76 L140 94 L122 112 M107 71 L93 117" fill="none" stroke="url(#hxcInk)" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M44 66a62 62 0 0 1 38-34" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="7" strokeLinecap="round" />
          </svg>} pop="Đã kích hoạt API Key" tagTop="Giá từ" tagMain="199K" tagBottom="/ tháng" badge="Tự động 24/7" tip="Xem bảng giá" />}
      />
    ),
  },
  {
    theme: "hs-violet",
    kicker: "GumballZ • Sản phẩm & Dịch vụ",
    title: <>Thuê code, mua Tool MMO &amp;<br /><em>bàn giao tự động</em></>,
    desc: <>Đặt đơn lập trình Website, Automation, MMO Bot theo yêu cầu hoặc mua ngay Source Code, Khoá học thực chiến bàn giao tự động 24/7.</>,
    ctaPrimary: { label: "Đặt đơn dịch vụ", href: "/orders/new" },
    ctaSecondary: { label: "Kho sản phẩm số", href: "/store" },
    points: ["Tải xuống tức thì", "Theo dõi trực tiếp", "Bảo hành uy tín"],
    art: (
      <HxArt
        steps={[
          { icon: <img src="/icons/hero/laptop.svg" width="34" height="34" decoding="async" alt="" />, title: "Chọn sản phẩm", from: "Đang khởi tạo", to: "Đã chọn sản phẩm", href: "/store" },
          { icon: <img src="/icons/hero/money-bag.svg" width="34" height="34" decoding="async" alt="" />, title: "Thanh toán số dư ví", from: "Đang xác nhận", to: "Thanh toán xong", href: "/account" },
          { icon: <img src="/icons/hero/clipboard.svg" width="34" height="34" decoding="async" alt="" />, title: "Nhận bàn giao ngay", from: "Đang đóng gói", to: "Bàn giao hoàn tất", href: "/history" },
        ]}
        core={<GaugeCore href="/store" rate={<>99.9<small>%</small></>} label="Uptime hệ thống" tagTop="Hỗ trợ" tagMain="24/7" tagBottom="Kỹ thuật" badge="Bảo hành uy tín" />}
      />
    ),
  },
  {
    theme: "hs-sky",
    kicker: "GumballZ • Hỗ trợ khách hàng",
    title: <>Hỗ trợ kỹ thuật nhanh qua<br /><em>Telegram &amp; Facebook</em></>,
    desc: <>Cập nhật API mới, thông báo bảo trì và hỗ trợ tích hợp trực tiếp trong nhóm. Cần hỗ trợ đơn hàng vui lòng nhắn kèm mã đơn.</>,
    ctaPrimary: { label: "Vào Group Telegram", href: "/contact" },
    ctaSecondary: { label: "Channel thông báo", href: "/contact" },
    cards: (
      <HzCards
        items={[
          { icon: <Clock size={14} />, small: "Đang trực", b: "08:00 - 23:00", href: "/contact", on: true },
          { icon: <Zap size={14} />, small: "Nhanh nhất", b: "Telegram", href: "/contact" },
          { icon: <MessageSquare size={14} />, small: "Cộng đồng", b: "Group FB", href: "/contact" },
        ]}
      />
    ),
    art: (
      <ChatFeed
        title="Cộng đồng GumballZ Official"
        sub="Kênh hỗ trợ chính thức"
        msgs={[
          { icon: <ShoppingBag size={13} />, b: "Thuê API Shopee, TikTok, Lazada", s: "Giá chỉ từ 199.000đ / tháng" },
          { icon: <BookOpen size={13} />, b: "Tài liệu RESTful đầy đủ", s: "Tích hợp nhanh, kích hoạt tự động" },
          { icon: <Headphones size={13} />, b: "Hỗ trợ kỹ thuật trực tiếp", s: "Giải đáp & xử lý sự cố nhanh chóng" },
        ]}
      />
    ),
  },
];

const API_SLIDES_LEGACY: LegacyHeroSlide[] = [
  {
    theme: "hs-blue",
    kicker: "GumballZ API Gateway • X-API-Key",
    title: <>Thuê API theo tháng, trả bằng ví,<br /><em>gọi được ngay</em></>,
    desc: <>Chọn gói, bấm mua là kích hoạt tự động trên API key của bạn. Một key dùng chung cho mọi nền tảng, hạn mức và tốc độ minh bạch theo từng gói.</>,
    ctaPrimary: { label: "Tài liệu & Chạy thử API", href: "/docs" },
    ctaSecondary: { label: "Nạp tiền vào ví", href: "/account" },
    art: (
      <HxArt
        steps={[
          { icon: <img src="/icons/hero/money-bag.svg" width="34" height="34" decoding="async" alt="" />, title: "Nạp tiền vào ví", from: "Chờ chuyển khoản", to: "Đã cộng vào ví", href: "/account" },
          { icon: <img src="/icons/hero/key.svg" width="34" height="34" decoding="async" alt="" />, title: "Xác thực X-API-Key", from: "Đang kiểm tra key", to: "Key hợp lệ • Quota OK", href: "/rent-api" },
          { icon: <img src="/icons/hero/laptop.svg" width="34" height="34" decoding="async" alt="" />, title: "Ký số & Gọi Upstream", from: "Đang ký request", to: "Zero-Log Pass-Through", href: "/rent-api" },
        ]}
        core={<IconCore href="/rent-api" icon={<Zap size={58} />} pop="200 OK • 38ms" tagTop="Độ trễ trung bình" tagMain="38ms" tagBottom="200 OK • JSON" badge="SLA" tip="Zero-Log Cookie" />}
      />
    ),
  },
  {
    theme: "hs-violet",
    kicker: "GumballZ API Gateway • Đa nền tảng TMĐT",
    title: <>Băng thông tốc độ cao, hạ tầng<br /><em>ổn định 99.9%</em></>,
    desc: <>Hỗ trợ đầy đủ Shopee, TikTok, Lazada, Taobao với cơ chế tự động cân bằng tải, chống nghẽn request và theo dõi lưu lượng thời gian thực.</>,
    ctaPrimary: { label: "Tài liệu & Chạy thử API", href: "/docs" },
    ctaSecondary: { label: "Nạp tiền vào ví", href: "/account" },
    art: (
      <HxArt
        steps={[
          { icon: <ShoppingBag size={19} />, title: "Shopee & Affiliate API", from: "Đang đồng bộ cluster", to: "338+ Endpoint ONLINE", href: "/rent-api/shopee" },
          { icon: <MessageSquare size={19} />, title: "TikTok Shop & KOL API", from: "Đang cân bằng tải", to: "120+ Endpoint ONLINE", href: "/rent-api/tiktok-app" },
          { icon: <Zap size={19} />, title: "Lazada & Taobao API", from: "Đang kết nối node", to: "Realtime Crawl OK", href: "/rent-api" },
        ]}
        core={<GaugeCore href="/rent-api" rate={<>99.9<small>%</small></>} label="Uptime hệ thống" tagTop="1 API Key" tagMain="mọi nền tảng" tagBottom="Gói Free 0đ/tháng" badge="Tự động 24/7" />}
      />
    ),
  },
  {
    theme: "hs-sky",
    kicker: "GumballZ API Gateway • RESTful & Playground",
    title: <>Tài liệu chuẩn RESTful, tích hợp<br /><em>trong 5 phút</em></>,
    desc: <>Cung cấp sẵn mẫu code cURL, Node.js, Python, Go và môi trường chạy thử trực tiếp trên trình duyệt. Nâng hoặc đổi gói linh hoạt bất cứ lúc nào.</>,
    ctaPrimary: { label: "Tài liệu & Chạy thử API", href: "/docs" },
    ctaSecondary: { label: "Nạp tiền vào ví", href: "/account" },
    art: (
      <ChatFeed
        title="GumballZ Live API Playground"
        sub="Cluster phản hồi thời gian thực"
        footA="Đang thực thi request"
        footB="Hỗ trợ cURL, Node.js, Python, Go, PHP…"
        msgs={[
          { icon: <Zap size={13} />, b: "GET /v1/shopee/item/detail", s: "200 OK • 38ms • Đã trừ 1 lượt quota" },
          { icon: <Zap size={13} />, b: "POST /v1/affiliate/shortlink", s: "200 OK • 42ms • Tự động ký Signature" },
          { icon: <Zap size={13} />, b: "GET /v1/tiktok/profile/info", s: "200 OK • 29ms • Zero-Log Pass-Through" },
        ]}
      />
    ),
  },
];

const FORUM_SLIDES_LEGACY: LegacyHeroSlide[] = [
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

/* ------------------------------------------------------------------ */
/* Nội dung slide CMS mặc định — chép Y NGUYÊN chữ hiện tại (kicker,   */
/* title, desc, price, CTA, points). Title dùng "\n": dòng sau <em>;   */
/* price dùng **...** cho phần in đậm (đúng JSX cũ).                   */
/* ------------------------------------------------------------------ */

export const HOME_SLIDES_DATA: CmsHeroSlide[] = [
  {
    theme: "hs-blue",
    kicker: "GumballZ • Cho thuê API TMĐT",
    title: "Cho thuê API Shopee, TikTok,\ntự động 24/7",
    price: "Giá từ **199.000đ/tháng.**",
    desc: "Thuê API thương mại điện tử theo tháng, trả bằng số dư ví, gói kích hoạt tự động trên API key sau vài giây.",
    ctaPrimary: { label: "Thuê API ngay", href: "/rent-api" },
    ctaSecondary: { label: "Xem bảng giá", href: "/rent-api" },
    points: ["Kích hoạt tự động", "RESTful tài liệu đủ", "Uptime 99.9% ổn định"],
    art: "coin",
  },
  {
    theme: "hs-violet",
    kicker: "GumballZ • Sản phẩm & Dịch vụ",
    title: "Thuê code, mua Tool MMO &\nbàn giao tự động",
    desc: "Đặt đơn lập trình Website, Automation, MMO Bot theo yêu cầu hoặc mua ngay Source Code, Khoá học thực chiến bàn giao tự động 24/7.",
    ctaPrimary: { label: "Đặt đơn dịch vụ", href: "/orders/new" },
    ctaSecondary: { label: "Kho sản phẩm số", href: "/store" },
    points: ["Tải xuống tức thì", "Theo dõi trực tiếp", "Bảo hành uy tín"],
    art: "gauge",
  },
  {
    theme: "hs-sky",
    kicker: "GumballZ • Hỗ trợ khách hàng",
    title: "Hỗ trợ kỹ thuật nhanh qua\nTelegram & Facebook",
    desc: "Cập nhật API mới, thông báo bảo trì và hỗ trợ tích hợp trực tiếp trong nhóm. Cần hỗ trợ đơn hàng vui lòng nhắn kèm mã đơn.",
    ctaPrimary: { label: "Vào Group Telegram", href: "/contact" },
    ctaSecondary: { label: "Channel thông báo", href: "/contact" },
    art: "none",
  },
];

export const API_SLIDES_DATA: CmsHeroSlide[] = [
  {
    theme: "hs-blue",
    kicker: "GumballZ API Gateway • X-API-Key",
    title: "Thuê API theo tháng, trả bằng ví,\ngọi được ngay",
    desc: "Chọn gói, bấm mua là kích hoạt tự động trên API key của bạn. Một key dùng chung cho mọi nền tảng, hạn mức và tốc độ minh bạch theo từng gói.",
    ctaPrimary: { label: "Tài liệu & Chạy thử API", href: "/docs" },
    ctaSecondary: { label: "Nạp tiền vào ví", href: "/account" },
    art: "coin",
  },
  {
    theme: "hs-violet",
    kicker: "GumballZ API Gateway • Đa nền tảng TMĐT",
    title: "Băng thông tốc độ cao, hạ tầng\nổn định 99.9%",
    desc: "Hỗ trợ đầy đủ Shopee, TikTok, Lazada, Taobao với cơ chế tự động cân bằng tải, chống nghẽn request và theo dõi lưu lượng thời gian thực.",
    ctaPrimary: { label: "Tài liệu & Chạy thử API", href: "/docs" },
    ctaSecondary: { label: "Nạp tiền vào ví", href: "/account" },
    art: "gauge",
  },
  {
    theme: "hs-sky",
    kicker: "GumballZ API Gateway • RESTful & Playground",
    title: "Tài liệu chuẩn RESTful, tích hợp\ntrong 5 phút",
    desc: "Cung cấp sẵn mẫu code cURL, Node.js, Python, Go và môi trường chạy thử trực tiếp trên trình duyệt. Nâng hoặc đổi gói linh hoạt bất cứ lúc nào.",
    ctaPrimary: { label: "Tài liệu & Chạy thử API", href: "/docs" },
    ctaSecondary: { label: "Nạp tiền vào ví", href: "/account" },
    art: "none",
  },
];

export const FORUM_SLIDES_DATA: CmsHeroSlide[] = [
  {
    theme: "hs-blue",
    kicker: "GumballZ Hub • Cộng đồng",
    title: "Cộng đồng Tool, Key &\ntài khoản game",
    desc: "Trao đổi kinh nghiệm dùng tool, key bản quyền, Coiz và tài khoản game cùng cộng đồng GumballZ.",
    ctaPrimary: { label: "Xem tài liệu", href: "/docs" },
    ctaSecondary: { label: "Liên hệ hỗ trợ", href: "/contact" },
    points: ["Chia sẻ kinh nghiệm", "Hỏi đáp nhanh", "Cộng đồng thân thiện"],
    art: "coin",
  },
  {
    theme: "hs-violet",
    kicker: "GumballZ Hub • Chia sẻ",
    title: "Chia sẻ tool, script &\nmẹo hay mỗi ngày",
    desc: "Mẹo dùng tool, script hữu ích và kinh nghiệm mua key, Coiz an toàn do cộng đồng đóng góp.",
    ctaPrimary: { label: "Xem bài viết", href: "/forum" },
    ctaSecondary: { label: "Mở cửa hàng", href: "/store" },
    points: ["Bài viết mỗi ngày", "Mẹo thực chiến", "An toàn khi mua"],
    art: "gauge",
  },
  {
    theme: "hs-sky",
    kicker: "GumballZ Hub • Hỗ trợ",
    title: "Hỏi đáp &\nhỗ trợ kỹ thuật nhanh",
    desc: "Gặp lỗi khi cài tool, kích hoạt key hay nạp Coiz? Đặt câu hỏi, cộng đồng và đội ngũ hỗ trợ sẽ trả lời.",
    ctaPrimary: { label: "Đặt câu hỏi", href: "/contact" },
    ctaSecondary: { label: "Xem tài liệu", href: "/docs" },
    art: "none",
  },
];

// Tên cũ — /rent-api và /forum vẫn import API_SLIDES / FORUM_SLIDES.
export const HOME_SLIDES: HeroSlide[] = HOME_SLIDES_DATA;
export const API_SLIDES: HeroSlide[] = API_SLIDES_DATA;
export const FORUM_SLIDES: HeroSlide[] = FORUM_SLIDES_DATA;

/* ------------------------------------------------------------------ */
/* Preset art: JSX art gốc, chỉ di chuyển vào record keyed theo        */
/* (art, bộ slide). Vì nội dung 3 bước / feed khác nhau giữa 3 bộ     */
/* (home/api/forum) nên mỗi key có 1 biến thể cho từng bộ — component  */
/* chọn biến thể theo route (pathname) hoặc prop artSet/cmsKey.        */
/* Art JSX chỉ tồn tại 1 lần: preset tham chiếu .art/.cards của slide  */
/* legacy tương ứng (HOME/API/FORUM_SLIDES_LEGACY bên trên).           */
/*   coin  = khối 3 bước + lõi icon/đồng xu (slide 1 mỗi bộ).          */
/*   gauge = khối 3 bước + đồng hồ đo (slide 2 mỗi bộ).                */
/*   steps = khối 3 bước + lõi icon (bộ home không có slide lõi-icon   */
/*           riêng nên dùng lại khối coin; admin chọn "steps" trên     */
/*           trang chủ sẽ thấy khối đồng xu).                          */
/*   none  = KHÔNG dùng khối HxArt 3 bước; preset none của mỗi bộ là   */
/*           khối feed trò chuyện (+ thẻ HzCards nếu có) vì cả 3 slide */
/*           sky mặc định đều dùng feed. Muốn "none" = thật sự trống,  */
/*           đổi HERO_ART_PRESETS.none thành { art: null } — nhưng    */
/*           khi đó slide 3 mặc định sẽ mất feed (khác ảnh trước).     */
/* ------------------------------------------------------------------ */

type HeroArtPreset = { art: ReactNode; cards?: ReactNode };

const HERO_ART_PRESETS: Record<HeroArtKey, Record<HeroArtSet, HeroArtPreset>> = {
  coin: {
    home: { art: HOME_SLIDES_LEGACY[0].art },
    api: { art: API_SLIDES_LEGACY[0].art },
    forum: { art: FORUM_SLIDES_LEGACY[0].art },
  },
  gauge: {
    home: { art: HOME_SLIDES_LEGACY[1].art },
    api: { art: API_SLIDES_LEGACY[1].art },
    forum: { art: FORUM_SLIDES_LEGACY[1].art },
  },
  steps: {
    home: { art: HOME_SLIDES_LEGACY[0].art },
    api: { art: API_SLIDES_LEGACY[0].art },
    forum: { art: FORUM_SLIDES_LEGACY[0].art },
  },
  none: {
    home: { art: HOME_SLIDES_LEGACY[2].art, cards: HOME_SLIDES_LEGACY[2].cards },
    api: { art: API_SLIDES_LEGACY[2].art },
    forum: { art: FORUM_SLIDES_LEGACY[2].art, cards: FORUM_SLIDES_LEGACY[2].cards },
  },
};

export default function HeroCarousel({ slides = HOME_SLIDES_DATA, label, cmsKey, artSet }: { slides?: HeroSlide[]; label?: string; cmsKey?: "cms_hero" | "cms_hero_api" | "cms_hero_forum"; artSet?: HeroArtSet }) {
  const lang = useLang();
  const ariaLabel = label ?? t(lang, "home.heroLabel");
  const pathname = usePathname();
  const set: HeroArtSet = artSet ?? setFromPathname(pathname);
  const key = cmsKey ?? CMS_KEY_BY_SET[set];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cmsSlides, setCmsSlides] = useState<CmsHeroSlide[] | null>(null);
  // Chỉ đọc CMS khi slide đang dùng là dạng dữ liệu CMS (title chuỗi).
  // Slide legacy (title ReactNode, vd. STORE_SLIDES ở /store) không đọc CMS.
  const cmsShaped = slides.every((s) => typeof (s as CmsHeroSlide).title === "string");

  useEffect(() => {
    if (!cmsShaped) return;
    let active = true;
    void fetchCmsSettings([key]).then((settings) => {
      if (!active) return;
      const parsed = parseCmsSlides(settings[key]);
      if (parsed) setCmsSlides(parsed);
    });
    return () => {
      active = false;
    };
  }, [key, cmsShaped]);

  const effective = cmsSlides ?? slides;

  useEffect(() => {
    if (paused || effective.length === 0) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % effective.length), 6500);
    return () => window.clearInterval(timer);
  }, [paused, effective.length]);

  if (effective.length === 0) return null;
  const safeIndex = index % effective.length;
  const slide = effective[safeIndex];
  const isLight = slide.theme === "hs-sky";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={ariaLabel}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`hs ${isLight ? "is-sky" : ""}`}
    >
      {effective.map((s, i) => {
        const TitleTag = i === 0 ? "h1" : "h2";
        // Slide CMS (title chuỗi) render từ dữ liệu + preset art; slide legacy
        // (title ReactNode, vd. STORE_SLIDES) render y nguyên như trước.
        const cms = typeof s.title === "string" ? (s as CmsHeroSlide) : null;
        const legacy = cms ? null : (s as LegacyHeroSlide);
        const preset = cms ? HERO_ART_PRESETS[cms.art ?? "none"][set] : null;
        return (
          <div key={i} className={`hs-slide ${s.theme} fx-sparkle ${i === safeIndex ? "is-on" : ""}`} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${effective.length}`} aria-hidden={i !== safeIndex}>
            <div className="hs-grid" aria-hidden="true" />
            <div className="hs-orb hs-orb-a" aria-hidden="true" />
            <div className="hs-orb hs-orb-b" aria-hidden="true" />
            <div className="hs-body">
              <p className="hs-in hs-kicker" style={{ "--d": "0.05s" } as CSSProperties}>
                <span />{s.kicker}
              </p>
              <TitleTag className="hs-in hs-title" style={{ "--d": "0.12s" } as CSSProperties}>{cms ? renderTitle(cms.title) : s.title}</TitleTag>
              {cms ? (
                cms.price ? <p className="hs-in hs-price" style={{ "--d": "0.16s" } as CSSProperties}>{renderInline(cms.price)}</p> : null
              ) : (
                legacy?.price ? <p className="hs-in hs-price" style={{ "--d": "0.16s" } as CSSProperties}>{legacy.price}</p> : null
              )}
              <p className="hs-in hs-text" style={{ "--d": "0.2s" } as CSSProperties}>{cms ? renderInline(cms.desc) : s.desc}</p>
              <div className="hs-in hs-ctas" style={{ "--d": "0.28s" } as CSSProperties}>
                <Link href={s.ctaPrimary.href} className={`hs-cta fx-press${cms?.buttonFx ? ` ${cms.buttonFx}` : ""}`}>{s.ctaPrimary.label} <ArrowRight size={14} /></Link>
                <Link href={s.ctaSecondary.href} className="hs-alt">{s.ctaSecondary.label}</Link>
              </div>
              {s.points && (
                <ul className="hs-in hs-points" style={{ "--d": "0.34s" } as CSSProperties}>
                  {s.points.map((p) => (
                    <li key={p}><span><Check size={11} strokeWidth={3.5} /></span>{p}</li>
                  ))}
                </ul>
              )}
              {cms ? preset?.cards : legacy?.cards}
            </div>
            {cms ? (
              <>
                {preset?.art}
                {cms.thumbUrl ? <img src={cms.thumbUrl} alt="" decoding="async" className="hs-thumb" /> : null}
                {cms.icon ? <img src={`/icons/hero/${cms.icon.includes(".") ? cms.icon : `${cms.icon}.svg`}`} alt="" decoding="async" className="hs-thumb" /> : null}
              </>
            ) : (
              legacy?.art
            )}
          </div>
        );
      })}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] flex items-end justify-between gap-3 px-4 pb-2.5 sm:px-[22px] lg:px-6">
        <div className="pointer-events-auto flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="hs-dots flex shrink-0 items-center gap-1.5" role="tablist" aria-label={t(lang, "home.hero.scene")}>
            {effective.map((s, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === safeIndex} aria-label={tf(lang, "home.hero.sceneN", { n: i + 1 })} onClick={() => setIndex(i)} className={`hs-dot ${i === safeIndex ? "is-on" : ""} ${i === safeIndex && paused ? "is-paused" : ""}`}><i /></button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
