import Link from "next/link";
import { ArrowUpRight, Mail, MessageCircle } from "lucide-react";
import Image from "next/image";
import { SiteStats } from "./SiteStats";

export function Footer(){
  return <footer className="border-t border-[var(--border-strong)] bg-[var(--surface)]">
    <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:grid-cols-2 md:px-10 lg:grid-cols-[1.4fr_.8fr_.8fr_.8fr]">
      <div>
        <Link href="/" className="inline-flex items-center gap-3">
          <span className="relative grid size-11 place-items-center overflow-hidden rounded-xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]"><Image src="/logo.png" alt="GumballZ Hub" fill sizes="44px" className="object-cover"/></span>
          <span translate="no" className="text-xl font-black text-[var(--foreground)]">GumballZ <span className="text-[var(--primary)]">Hub</span></span>
        </Link>
        <p className="mt-4 max-w-sm text-sm leading-6 text-[var(--muted)]">Cửa hàng công cụ số, key và Coiz cho cộng đồng GumballZ. Xem giá, theo dõi đơn và tìm hướng dẫn tại một nơi.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="rounded-full bg-[var(--primary-light)] px-3 py-1 text-xs font-bold text-[var(--primary)]">Giao nhanh</span>
          <span className="rounded-full bg-[var(--primary-light)] px-3 py-1 text-xs font-bold text-[var(--primary)]">Giá rõ ràng</span>
        </div>
      </div>
      <div>
        <h2 className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">Sản phẩm &amp; dịch vụ</h2>
        <ul className="mt-4 space-y-3 text-sm font-medium"><li><Link href="/store" className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">Cửa hàng</Link></li><li><Link href="/store/coiz" className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">Nạp Coiz</Link></li><li><Link href="/keys" className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">Key bản quyền</Link></li><li><Link href="/docs" className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">Tài liệu</Link></li></ul>
      </div>
      <div>
        <h2 className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">GumballZ Hub</h2>
        <ul className="mt-4 space-y-3 text-sm font-medium"><li><Link href="/account" className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">Tài khoản</Link></li><li><Link href="/history" className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">Lịch sử đơn hàng</Link></li><li><Link href="/lucky-wheel" className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">Vòng quay may mắn</Link></li><li><Link href="/terms" className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">Điều khoản dịch vụ</Link></li></ul>
      </div>
      <div>
        <h2 className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">Hỗ trợ</h2>
        <ul className="mt-4 space-y-3 text-sm font-medium">
          <li><Link href="/contact" className="inline-flex items-center gap-2 text-[var(--foreground)]/80 hover:text-[var(--primary)]"><MessageCircle size={16}/> Liên hệ hỗ trợ <ArrowUpRight size={14}/></Link></li>
          <li><a href="mailto:contact.gumballz@gmail.com" className="inline-flex items-center gap-2 text-[var(--foreground)]/80 hover:text-[var(--primary)]"><Mail size={16}/> contact.gumballz@gmail.com</a></li>
          <li><Link href="/privacy" className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">Chính sách bảo mật</Link></li>
          <li><Link href="/terms" className="text-[var(--foreground)]/80 hover:text-[var(--primary)]">Điều khoản dịch vụ</Link></li>
        </ul>
      </div>
    </div>
    <div className="border-t border-[var(--border-strong)] px-5 py-4 text-xs font-medium text-[var(--muted)] md:px-10">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <span>© {new Date().getFullYear()} GUMBALLZ HUB</span>
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1"><Link href="/privacy" className="hover:text-[var(--primary)]">Chính sách bảo mật</Link><Link href="/terms" className="hover:text-[var(--primary)]">Điều khoản dịch vụ</Link><SiteStats/></span>
      </div>
    </div>
  </footer>;
}
