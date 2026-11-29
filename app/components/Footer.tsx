import Link from "next/link";
import Image from "next/image";
import { SiteStats } from "./SiteStats";
import { getCmsSettings } from "@/app/lib/cms";

// Giá trị liên hệ trong CMS là { email: "..." } / { url: "..." }
// (theo app/lib/cms.ts); chuỗi trần chỉ để dự phòng.
function cmsContactText(value: unknown, field: "email" | "url"): string | undefined {
  if (typeof value === "string") return value.trim() || undefined;
  if (value && typeof value === "object") {
    const v = (value as Record<string, unknown>)[field];
    return typeof v === "string" && v.trim() ? v.trim() : undefined;
  }
  return undefined;
}

// Footer thiết kế riêng của GumballZ — KHÔNG theo bố cục 4 cột của Chocode.
// Bố cục mới: dải CTA "bầu trời đêm" (tái dùng .night-sky của hero) → hàng thương
// hiệu + thẻ liên hệ → danh mục link dạng "chips" theo hàng ngang → thanh bản
// quyền → chữ watermark GUMBALLZ khổ lớn. Toàn bộ link/bản quyền/liên hệ giữ
// nguyên từ footer cũ; link cộng đồng (Telegram/Facebook/Zalo) vẫn trỏ /contact
// vì GumballZ chưa có URL nhóm thật — không bịa link.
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
const col3Default = [
  { label: "Group Telegram GumballZ", href: "/contact" },
  { label: "Channel Telegram Thông báo", href: "/contact" },
  { label: "Group Facebook Cộng đồng", href: "/contact" },
  { label: "Fanpage GumballZ Official", href: "/contact" },
  { label: "Zalo Hỗ trợ trực tiếp", href: "/contact" },
];

function GroupHeading({ index, title }: { index: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="font-mono text-xs font-bold text-[var(--primary)]">{index}</span>
      <h2 className="text-xs font-bold uppercase tracking-[.16em] text-[var(--foreground)]">{title}</h2>
      <span aria-hidden="true" className="h-px flex-1 bg-[var(--border-strong)]" />
    </div>
  );
}

export async function Footer(){
  const settings = await getCmsSettings(["support_email", "telegram_url", "zalo_url"]);
  const email = cmsContactText(settings["support_email"], "email") ?? "contact.gumballz@gmail.com";
  // Chỉ href đổi khi CMS có giá trị; URL trống → giữ link /contact như cũ.
  // Facebook chưa có key CMS nên 2 link Facebook vẫn trỏ /contact.
  const telegramUrl = cmsContactText(settings["telegram_url"], "url");
  const zaloUrl = cmsContactText(settings["zalo_url"], "url");
  const col3 = col3Default.map((x) =>
    x.label.startsWith("Group Telegram") || x.label.startsWith("Channel Telegram")
      ? { ...x, href: telegramUrl ?? x.href }
      : x.label.startsWith("Zalo")
        ? { ...x, href: zaloUrl ?? x.href }
        : x,
  );
  const groups = [
    { index: "01", title: "Sản phẩm & dịch vụ", links: col1 },
    { index: "02", title: "Hệ sinh thái GumballZ", links: col2 },
    { index: "03", title: "Cộng đồng", links: col3 },
  ];
  return <footer className="bg-[var(--background)]">
    <div className="mx-auto max-w-7xl px-5 pt-12 md:px-10">
      {/* Dải CTA: nền bầu trời đêm của hero, khác hẳn footer phẳng của Chocode. */}
      <div className="night-sky relative overflow-hidden rounded-[2rem] shadow-[var(--elevation-card)]">
        <div aria-hidden="true" className="dots-bg absolute inset-0 opacity-60" />
        <div aria-hidden="true" className="absolute -right-16 -top-24 size-64 rounded-full border-[var(--border-strong)] opacity-60" />
        <div aria-hidden="true" className="absolute -bottom-28 -right-6 size-48 rounded-full border-[var(--border-strong)] opacity-40" />
        <div className="relative flex flex-col gap-6 p-7 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[var(--primary)]">Bắt đầu trong vài phút</p>
            <p className="mt-2 text-2xl font-black leading-tight text-[var(--foreground)] sm:text-3xl">Sẵn sàng tăng tốc cùng GumballZ?</p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Thuê API Shopee, TikTok, Lazada — hoặc đặt đơn lập trình theo đúng yêu cầu của bạn. Kích hoạt tự động, không chờ đợi.</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link href="/rent-api" className="chocode-btn chocode-btn-lg">Thuê API ngay →</Link>
            <Link href="/orders/new" className="chocode-btn-secondary chocode-btn-lg">Đặt đơn theo yêu cầu</Link>
          </div>
        </div>
      </div>

      {/* Hàng thương hiệu + thẻ liên hệ. */}
      <div className="grid gap-10 py-12 lg:grid-cols-[1.5fr_1fr] lg:gap-16">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="relative grid size-11 place-items-center overflow-hidden rounded-2xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]"><Image src="/logo.png" alt="GumballZ Hub" fill sizes="44px" className="object-cover"/></span>
            <span translate="no" className="text-xl font-black text-[var(--foreground)]">GumballZ <span className="text-[var(--primary)]">Hub</span></span>
          </Link>
          <p className="mt-4 max-w-md text-sm leading-6 text-[var(--muted)]">Hệ sinh thái cho thuê API thương mại điện tử tốc độ cao (Shopee, TikTok, Lazada, Taobao), chợ Source Code, Tool MMO và dịch vụ lập trình tự động hóa theo yêu cầu.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-light)] px-3 py-1.5 text-xs font-bold text-[var(--primary)]"><span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--success)]" />Kích hoạt tự động 24/7</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-light)] px-3 py-1.5 text-xs font-bold text-[var(--primary)]">Không lưu &amp; không sử dụng trái phép Cookie / Dữ liệu</span>
          </div>
        </div>
        <div className="chocode-card p-5 sm:p-6">
          <h2 className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]">Liên hệ GumballZ</h2>
          <a href={`mailto:${email}`} className="mt-3 block break-all text-base font-bold text-[var(--foreground)] hover:text-[var(--primary)]">{email}</a>
          <p className="mt-1.5 text-sm leading-6 text-[var(--muted)]">Cần hỗ trợ về API, đơn hàng hay tài khoản? Gửi email hoặc nhắn qua trang liên hệ.</p>
          <Link href="/contact" className="chocode-btn-secondary mt-4">Trang liên hệ →</Link>
        </div>
      </div>

      {/* Danh mục link dạng chips theo hàng ngang — thay cho 3 cột dọc của Chocode. */}
      <nav aria-label="Danh mục liên kết" className="space-y-8 border-t border-[var(--border-strong)] py-10">
        {groups.map((g) => (
          <section key={g.title}>
            <GroupHeading index={g.index} title={g.title} />
            <ul className="mt-4 flex flex-wrap gap-2">
              {g.links.map((x) => (
                <li key={x.label}>
                  <Link href={x.href} className="inline-flex rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium text-[var(--foreground)]/80 shadow-[var(--elevation-card)] transition-colors hover:border-[var(--border-focus)] hover:text-[var(--primary)]">{x.label}</Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>

      {/* Thanh bản quyền. */}
      <div className="border-t border-[var(--border-strong)] py-5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-xs font-medium text-[var(--muted)]">
          <span>© 2026 GumballZ. Phát triển &amp; vận hành bởi GUMBALLZ. Bảo lưu mọi quyền.</span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/privacy" className="hover:text-[var(--primary)]">Chính sách bảo mật</Link>
            <span aria-hidden="true">•</span>
            <Link href="/terms" className="hover:text-[var(--primary)]">Điều khoản dịch vụ</Link>
            <span aria-hidden="true">•</span>
            <a href={`mailto:${email}`} className="hover:text-[var(--primary)]">Email: {email}</a>
            <SiteStats />
          </span>
        </div>
      </div>
    </div>

    {/* Watermark khổ lớn, cắt nửa dưới — dấu ấn riêng, không có ở footer Chocode. */}
    <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden">
      <p className="mb-[-0.28em] text-center text-[18vw] font-black leading-none tracking-tight text-[var(--foreground)] opacity-[0.05] lg:text-[11rem]">GUMBALLZ</p>
    </div>
  </footer>;
}
