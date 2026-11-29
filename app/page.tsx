import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bolt, Box, Gamepad2, KeyRound, LifeBuoy, Mail, MessageCircle, BookOpen, ShieldCheck, UserRound, WalletCards } from "lucide-react";
import HeroCarousel from "./components/HeroCarousel";
import HomeSearch from "./components/HomeSearch";
import LoginStrip from "./components/LoginStrip";
import KeyLookup from "./components/KeyLookup";
import FeaturedProducts from "./components/FeaturedProducts";
import FeaturedGameAccounts from "./components/FeaturedGameAccounts";

const strips = [
  { label: "TOOL / SCRIPT", title: "Công cụ số", copy: "Tool, script và tiện ích được mô tả rõ ràng.", href: "/store?category=tool", icon: Box, tone: "bg-sky-500/10 text-sky-500" },
  { label: "LICENSE / ACCESS", title: "Key bản quyền", copy: "Chọn thời hạn, mua và kiểm tra key trong vài bước.", href: "/keys", icon: KeyRound, tone: "bg-emerald-500/10 text-emerald-500" },
  { label: "DISCORD / MINECRAFT", title: "Nạp Coiz", copy: "Nạp Coiz Discord bằng ID hoặc xu Minecraft bằng tên người chơi.", href: "/store/coiz", icon: WalletCards, tone: "bg-amber-500/10 text-amber-500" },
  { label: "GAME ACCOUNTS", title: "Tài khoản game", copy: "Túi mù, acc riêng và acc cộng đồng. Xem rõ trước khi mua.", href: "/store/cong-dong", icon: Gamepad2, tone: "bg-violet-500/10 text-violet-500" },
];

const contacts = [
  { label: "Email hỗ trợ", value: "contact.gumballz@gmail.com", href: "mailto:contact.gumballz@gmail.com", icon: Mail, tone: "bg-sky-500/10 text-sky-500" },
  { label: "Liên hệ hỗ trợ", value: "Mở trang liên hệ", href: "/contact", icon: MessageCircle, tone: "bg-emerald-500/10 text-emerald-500" },
  { label: "Tài liệu hướng dẫn", value: "Cài đặt & kích hoạt key", href: "/docs", icon: BookOpen, tone: "bg-amber-500/10 text-amber-500" },
  { label: "Tài khoản / Đơn hàng", value: "Theo dõi đơn của bạn", href: "/account", icon: UserRound, tone: "bg-violet-500/10 text-violet-500" },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <HeroCarousel />

      <section aria-label="Danh mục chính" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {strips.map(({ label, title, copy, href, icon: Icon, tone }) => (
          <Link key={title} href={href} className="chocode-card group flex min-h-[190px] flex-col p-5">
            <div className="flex items-start justify-between">
              <span className={`grid size-11 place-items-center rounded-xl ${tone}`}><Icon size={21} /></span>
              <ArrowUpRight size={17} className="text-[var(--muted)] transition group-hover:text-[var(--primary)]" />
            </div>
            <p className="mt-5 text-[10px] font-bold uppercase tracking-[.16em] text-[var(--muted)]">{label}</p>
            <h2 className="mt-1 text-lg font-black text-[var(--foreground)]">{title}</h2>
            <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{copy}</p>
            <span className="mt-auto flex items-center gap-1 pt-4 text-sm font-bold text-[var(--primary)]">Xem ngay <ArrowRight size={15} /></span>
          </Link>
        ))}
      </section>

      <HomeSearch />
      <LoginStrip />

      <section aria-labelledby="new-products-title" className="pt-3">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">Mới nhất / Featured</p>
            <h2 id="new-products-title" className="mt-1 text-2xl font-black uppercase tracking-tight text-[var(--foreground)] sm:text-3xl">Sản phẩm mới</h2>
          </div>
          <Link href="/store" className="inline-flex items-center gap-1 text-sm font-bold text-[var(--primary)] hover:underline">Xem tất cả <ArrowRight size={16} /></Link>
        </div>
        <FeaturedProducts />
      </section>

      <section aria-labelledby="game-accounts-title" className="pt-3">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">GumballZ / Game Accounts</p>
            <h2 id="game-accounts-title" className="mt-1 text-2xl font-black uppercase tracking-tight text-[var(--foreground)] sm:text-3xl">Tài khoản game</h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-[var(--muted)]">Túi mù, acc riêng và acc cộng đồng. Xem chính sách và chọn cách nhận acc phù hợp.</p>
          </div>
          <Link href="/store/cong-dong" className="chocode-btn-secondary text-sm">Xem danh mục acc <ArrowRight size={16} /></Link>
        </div>
        <FeaturedGameAccounts />
      </section>

      <section aria-label="Kiểm tra key" className="grid items-start gap-5 pt-3 lg:grid-cols-[.7fr_1.3fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">GumballZ / Quick Check</p>
          <h2 className="mt-2 text-2xl font-black uppercase text-[var(--foreground)] sm:text-3xl">Key của bạn<br />vẫn còn hạn?</h2>
          <p className="mt-3 max-w-sm text-sm font-medium leading-6 text-[var(--muted)]">Dán key để xem trạng thái, loại giấy phép và thời gian còn hiệu lực.</p>
          <Link href="/docs?article=key-activation" className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--primary)] hover:underline">Hướng dẫn kích hoạt <ArrowUpRight size={16} /></Link>
        </div>
        <KeyLookup />
      </section>

      <section aria-labelledby="contact-title" className="chocode-card p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="contact-title" className="flex items-center gap-2 text-lg font-black uppercase tracking-tight text-[var(--foreground)] sm:text-xl">
              Kênh liên hệ &amp; hỗ trợ trực tiếp <span className="size-2 rounded-full bg-[var(--success)]" />
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Phản hồi qua email và trang liên hệ.</p>
          </div>
          <Link href="/contact" className="chocode-btn text-sm">Liên hệ ngay <ArrowRight size={16} /></Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {contacts.map(({ label, value, href, icon: Icon, tone }) => {
            return (
              <a key={label} href={href} className="group flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-3.5 transition hover:-translate-y-0.5 hover:border-[var(--border-focus)]">
                <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}><Icon size={19} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-[var(--foreground)]">{label}</span>
                  <span className="block truncate text-xs text-[var(--muted)]">{value}</span>
                </span>
                <ArrowUpRight size={16} className="shrink-0 text-[var(--muted)] transition group-hover:text-[var(--primary)]" />
              </a>
            );
          })}
        </div>
      </section>

      <section aria-label="Cam kết" className="grid gap-4 pb-2 sm:grid-cols-3">
        {[
          { icon: ShieldCheck, title: "Thanh toán rõ ràng", desc: "Giá và mã đơn được hiển thị trước khi chuyển khoản." },
          { icon: Bolt, title: "Nhận hàng nhanh", desc: "Theo dõi trạng thái đơn trong tài khoản." },
          { icon: LifeBuoy, title: "Hướng dẫn sẵn có", desc: "Tài liệu và hỗ trợ luôn gần sản phẩm." },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="chocode-card flex items-center gap-3 p-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><Icon size={20} /></span>
            <div><p className="font-bold text-[var(--foreground)]">{title}</p><p className="text-xs leading-5 text-[var(--muted)]">{desc}</p></div>
          </div>
        ))}
      </section>
    </main>
  );
}
