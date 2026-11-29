import Link from "next/link";
import Image from "next/image";
import { SiteStats } from "./SiteStats";

// Chân trang copy theo chocode.com.vn, chỉ đổi tên ChoCode → GumballZ.
// Link cộng đồng (Telegram/Facebook/Zalo của Chocode) KHÔNG copy — trỏ về /contact,
// user gắn link nhóm của mình sau.
const col1 = [
  { label: "Thuê API Shopee, TikTok, Lazada", href: "/rent-api" },
  { label: "Tài liệu & Playground API", href: "/docs" },
  { label: "Chợ Source Code & Tool MMO", href: "/store" },
  { label: "Đặt đơn lập trình theo yêu cầu", href: "/orders/new" },
  { label: "Thư viện phần mềm miễn phí", href: "/tools" },
];
const col2 = [
  { label: "GumballZ Voice Studio (84+ giọng AI)", href: "/tools" },
  { label: "Khoá học lập trình thực chiến", href: "/courses" },
  { label: "Diễn đàn cộng đồng MMO & Dev", href: "/forum" },
  { label: "Chính sách bảo mật (Zero-Log Cookie)", href: "/privacy" },
  { label: "Điều khoản dịch vụ & Cam kết SLA", href: "/terms" },
];
const col3 = [
  { label: "Group Telegram GumballZ", href: "/contact" },
  { label: "Channel Telegram Thông báo", href: "/contact" },
  { label: "Group Facebook Cộng đồng", href: "/contact" },
  { label: "Fanpage GumballZ Official", href: "/contact" },
  { label: "Zalo Hỗ trợ trực tiếp", href: "/contact" },
];

export function Footer(){
  return <footer className="border-t border-[var(--border-strong)] bg-[var(--surface)]">
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:grid-cols-2 md:px-10 lg:grid-cols-[1.4fr_.8fr_.8fr_.8fr]">
      <div>
        <Link href="/" className="inline-flex items-center gap-3">
          <span className="relative grid size-11 place-items-center overflow-hidden rounded-xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]"><Image src="/logo.png" alt="GumballZ Hub" fill sizes="44px" className="object-cover"/></span>
          <span translate="no" className="text-xl font-black text-[var(--foreground)]">GumballZ <span className="text-[var(--primary)]">Hub</span></span>
        </Link>
        <p className="mt-4 max-w-sm text-sm leading-6 text-[var(--muted)]">Hệ sinh thái cho thuê API thương mại điện tử tốc độ cao (Shopee, TikTok, Lazada, Taobao), chợ Source Code, Tool MMO và dịch vụ lập trình tự động hóa theo yêu cầu.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-[var(--primary-light)] px-3 py-1 text-xs font-bold text-[var(--primary)]">Kích hoạt tự động 24/7</span>
          <span className="rounded-full bg-[var(--primary-light)] px-3 py-1 text-xs font-bold text-[var(--primary)]">Không lưu &amp; không sử dụng trái phép Cookie / Dữ liệu</span>
        </div>
      </div>
      <div>
        <h2 className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">Sản phẩm &amp; dịch vụ</h2>
        <ul className="mt-4 space-y-3 text-sm font-medium">{col1.map(x=><li key={x.label}><Link href={x.href} className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">{x.label}</Link></li>)}</ul>
      </div>
      <div>
        <h2 className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">Hệ sinh thái GumballZ</h2>
        <ul className="mt-4 space-y-3 text-sm font-medium">{col2.map(x=><li key={x.label}><Link href={x.href} className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">{x.label}</Link></li>)}</ul>
      </div>
      <div>
        <h2 className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">Cộng đồng</h2>
        <ul className="mt-4 space-y-3 text-sm font-medium">{col3.map(x=><li key={x.label}><Link href={x.href} className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">{x.label}</Link></li>)}</ul>
      </div>
    </div>
    <div className="border-t border-[var(--border-strong)] px-5 py-4 text-xs font-medium text-[var(--muted)] md:px-10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <span>© 2026 GumballZ. Phát triển &amp; vận hành bởi GUMBALLZ. Bảo lưu mọi quyền.</span>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1"><Link href="/privacy" className="hover:text-[var(--primary)]">Chính sách bảo mật</Link><span aria-hidden="true">•</span><Link href="/terms" className="hover:text-[var(--primary)]">Điều khoản dịch vụ</Link><span aria-hidden="true">•</span><a href="mailto:contact.gumballz@gmail.com" className="hover:text-[var(--primary)]">Email: contact.gumballz@gmail.com</a><SiteStats/></span>
      </div>
    </div>
  </footer>;
}
