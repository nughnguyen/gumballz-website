import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { SiteStats } from "./SiteStats";
import { T } from "./language";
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
// Mỗi link giữ `label` tiếng Việt để so khớp logic (vd col3 đổi href theo
// CMS) và `k` để hiển thị qua <T> (Footer là Server Component).
const col1 = [
  { label: "Thuê API Shopee, TikTok, Lazada", k: "chrome.footer.linkRentApi", href: "/rent-api" },
  { label: "Tài liệu & Playground API", k: "chrome.footer.linkDocs", href: "/docs" },
  { label: "Chợ Source Code & Tool MMO", k: "chrome.footer.linkMarket", href: "/store" },
  { label: "Đặt đơn lập trình theo yêu cầu", k: "chrome.footer.linkOrder", href: "/orders/new" },
  { label: "Thư viện phần mềm miễn phí", k: "chrome.footer.linkFreeTools", href: "/tools" },
];
const col2 = [
  { label: "GumballZ Voice Studio (84+ giọng AI)", k: "chrome.footer.linkVoice", href: "/tools" },
  { label: "Khoá học lập trình thực chiến", k: "chrome.footer.linkCourses", href: "/courses" },
  { label: "Diễn đàn cộng đồng MMO & Dev", k: "chrome.footer.linkForum", href: "/forum" },
  { label: "Chính sách bảo mật (Zero-Log Cookie)", k: "chrome.footer.linkPrivacy", href: "/privacy" },
  { label: "Điều khoản dịch vụ & Cam kết SLA", k: "chrome.footer.linkTerms", href: "/terms" },
];
const col3Default = [
  { label: "Group Telegram GumballZ", k: "chrome.footer.linkTeleGroup", href: "/contact" },
  { label: "Channel Telegram Thông báo", k: "chrome.footer.linkTeleChannel", href: "/contact" },
  { label: "Group Facebook Cộng đồng", k: "chrome.footer.linkFbGroup", href: "/contact" },
  { label: "Fanpage GumballZ Official", k: "chrome.footer.linkFanpage", href: "/contact" },
  { label: "Zalo Hỗ trợ trực tiếp", k: "chrome.footer.linkZalo", href: "/contact" },
];

function GroupHeading({ index, title }: { index: string; title: ReactNode }) {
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
    { index: "01", titleKey: "chrome.footer.groupProducts", links: col1 },
    { index: "02", titleKey: "chrome.footer.groupEcosystem", links: col2 },
    { index: "03", titleKey: "chrome.footer.groupCommunity", links: col3 },
  ];
  return <footer className="bg-[var(--background)]">
    <div className="mx-auto max-w-7xl px-5 pt-8 md:px-10">
      {/* Dải CTA: nền bầu trời đêm của hero, khác hẳn footer phẳng của Chocode. */}
      <div className="night-sky relative overflow-hidden rounded-3xl shadow-[var(--elevation-card)]">
        <div aria-hidden="true" className="dots-bg absolute inset-0 opacity-60" />
        <div aria-hidden="true" className="absolute -right-16 -top-24 size-64 rounded-full border-[var(--border-strong)] opacity-60" />
        <div aria-hidden="true" className="absolute -bottom-28 -right-6 size-48 rounded-full border-[var(--border-strong)] opacity-40" />
        <div className="relative flex flex-col gap-4 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[var(--primary)]"><T k="chrome.footer.ctaKicker" /></p>
            <p className="mt-2 text-xl font-black leading-tight text-[var(--foreground)] sm:text-2xl"><T k="chrome.footer.ctaTitle" /></p>
            <p className="mt-1.5 text-sm leading-6 text-[var(--muted)]"><T k="chrome.footer.ctaDesc" /></p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link href="/rent-api" className="chocode-btn"><T k="chrome.footer.rentApiNow" /></Link>
            <Link href="/orders/new" className="chocode-btn-secondary"><T k="chrome.footer.orderCustom" /></Link>
          </div>
        </div>
      </div>

      {/* Hàng thương hiệu + thẻ liên hệ. */}
      <div className="grid gap-6 py-8 lg:grid-cols-[1.5fr_1fr] lg:gap-10">
        <div>
          <Link href="/" className="inline-flex items-center gap-3">
            <span className="relative grid size-11 place-items-center overflow-hidden rounded-2xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]"><Image src="/logo.png" alt="GumballZ Hub" fill sizes="44px" className="object-cover"/></span>
            <span translate="no" className="text-xl font-black text-[var(--foreground)]">GumballZ <span className="text-[var(--primary)]">Hub</span></span>
          </Link>
          <p className="mt-3 max-w-md text-sm leading-6 text-[var(--muted)]"><T k="chrome.footer.about" /></p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-light)] px-3 py-1.5 text-xs font-bold text-[var(--primary)]"><span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--success)]" /><T k="chrome.footer.badgeAuto" /></span>
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-light)] px-3 py-1.5 text-xs font-bold text-[var(--primary)]"><T k="chrome.footer.badgeNoCookie" /></span>
          </div>
        </div>
        <div className="chocode-card p-4 sm:p-5">
          <h2 className="text-xs font-bold uppercase tracking-[.16em] text-[var(--muted)]"><T k="chrome.footer.contactHeading" /></h2>
          <a href={`mailto:${email}`} className="mt-2 block break-all text-sm font-bold text-[var(--foreground)] hover:text-[var(--primary)]">{email}</a>
          <p className="mt-1.5 text-sm leading-6 text-[var(--muted)]"><T k="chrome.footer.contactDesc" /></p>
          <Link href="/contact" className="chocode-btn-secondary mt-3"><T k="chrome.footer.contactPage" /></Link>
        </div>
      </div>

      {/* Danh mục link dạng chips theo hàng ngang — thay cho 3 cột dọc của Chocode. */}
      <nav aria-label="Danh mục liên kết" className="space-y-5 border-t border-[var(--border-strong)] py-6">
        {groups.map((g) => (
          <section key={g.titleKey}>
            <GroupHeading index={g.index} title={<T k={g.titleKey} />} />
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {g.links.map((x) => (
                <li key={x.label}>
                  <Link href={x.href} className="inline-flex rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--foreground)]/80 shadow-[var(--elevation-card)] transition-colors hover:border-[var(--border-focus)] hover:text-[var(--primary)]"><T k={x.k} /></Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>

      {/* Thanh bản quyền. */}
      <div className="border-t border-[var(--border-strong)] py-4">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 text-xs font-medium text-[var(--muted)]">
          <span><T k="chrome.footer.copyright" /></span>
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/privacy" className="hover:text-[var(--primary)]"><T k="chrome.footer.privacy" /></Link>
            <span aria-hidden="true">•</span>
            <Link href="/terms" className="hover:text-[var(--primary)]"><T k="chrome.footer.terms" /></Link>
            <span aria-hidden="true">•</span>
            <a href={`mailto:${email}`} className="hover:text-[var(--primary)]"><T k="chrome.footer.emailLabel" v={{ email }} /></a>
            <SiteStats />
          </span>
        </div>
      </div>
    </div>

    {/* Watermark khổ lớn — hiện đủ chữ GUMBALLZ trên mọi cỡ màn hình:
        cỡ chữ theo vw để chữ luôn vừa khung (không tràn ngang), không còn
        margin âm cắt nửa dưới như trước; thêm padding dưới cho thoáng. */}
    <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden px-2 pb-4">
      <p className="text-center text-[12vw] font-black leading-none tracking-tight whitespace-nowrap text-[var(--foreground)] opacity-[0.05] md:text-[11vw] lg:text-[10rem]">GUMBALLZ</p>
    </div>
  </footer>;
}
