import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Boxes, Gamepad2, Plug } from "lucide-react";
import { CMS_DEFAULTS, getCmsSettings, type CmsDocSection } from "@/app/lib/cms";
import { T } from "@/app/components/language";

// Trang hub tài liệu — chỉ tổ chức lại, không bịa nội dung:
// (1) Tài liệu mod Minecraft → nội dung sẵn có ở /docs/mc (plugin GumballZPay).
// (2) Tài liệu thư viện Roblox → nội dung sẵn có ở /docs/roblox (GumballZ Library).
// Mục Tài liệu API (/docs/api) ĐÃ XOÁ 30/11/2026 theo yêu cầu user (không bán API):
// route app/docs/api/page.tsx đã xoá, 441 endpoint của 4 nền tảng tiktok /
// chatgpt / shopee / gemini đã gỡ khỏi public/data/rent-api-endpoints.json
// (còn 827 endpoint của muse, shopee-affiliate, lazada, taobao, tiktok-app
// cho trang /rent-api/[slug] dùng). Nguồn dữ liệu: CMS (cms_docs), lỗi/trống
// → fallback DEFAULT_DOC_SECTIONS. Admin chỉ quản lý MỤC/nhóm.

// 2 mục mặc định — nguồn thật duy nhất nằm ở CMS_DEFAULTS.cms_docs trong
// app/lib/cms.ts (trang /admin/content dùng cùng giá trị làm điểm xuất phát).
export const DEFAULT_DOC_SECTIONS: CmsDocSection[] = CMS_DEFAULTS.cms_docs.sections;

// Đọc CMS (cms_docs); lỗi/trống → fallback dữ liệu cứng. Trang dynamic để
// sửa CMS là thấy ngay, không cần deploy lại. Mục "api" (nếu còn trong CMS
// cũ) bị lọc bỏ — trang /docs/api đã xoá nên không render thẻ chết.
export const dynamic = "force-dynamic";

async function loadSections(): Promise<CmsDocSection[]> {
  const settings = await getCmsSettings(["cms_docs"]);
  const raw = settings["cms_docs"] as { sections?: unknown } | undefined;
  if (raw && Array.isArray(raw.sections)) {
    return (raw.sections as CmsDocSection[]).filter((s) => s.visible !== false && s.id !== "api");
  }
  return DEFAULT_DOC_SECTIONS;
}

const SECTION_ICONS = { Plug, Boxes, Gamepad2, BookOpen } as const;

function DocSectionCard({ section }: { section: CmsDocSection }) {
  const Icon = (SECTION_ICONS as Record<string, (typeof SECTION_ICONS)[keyof typeof SECTION_ICONS]>)[section.icon ?? ""] ?? BookOpen;

  if (section.id === "mc") {
    return (
      <article className="hub-card flex flex-col p-5 sm:p-6">
        <span className="grid size-11 place-items-center rounded-xl bg-[#059669] text-white shadow-[var(--elevation-card)]">
          <Boxes size={20} />
        </span>
        <h2 className="mt-4 text-xl font-black text-[var(--foreground)]">{section.title}</h2>
        <p className="mt-2 flex-1 text-sm leading-6 text-[var(--muted)]">{section.description}</p>
        <p className="mt-4 text-xs font-bold leading-5 text-[var(--muted)]">
          <T k="docpage.mcTopics" />
        </p>
        <Link href={section.href} className="hub-btn mt-5 justify-center text-sm">
          <T k="docpage.mcOpen" /> <ArrowRight size={16} />
        </Link>
      </article>
    );
  }

  if (section.id === "roblox") {
    return (
      <article className="hub-card flex flex-col p-5 sm:p-6">
        <span className="grid size-11 place-items-center rounded-xl bg-[#0284c7] text-white shadow-[var(--elevation-card)]">
          <Gamepad2 size={20} />
        </span>
        <h2 className="mt-4 text-xl font-black text-[var(--foreground)]">{section.title}</h2>
        <p className="mt-2 flex-1 text-sm leading-6 text-[var(--muted)]">{section.description}</p>
        <p className="mt-4 text-xs font-bold leading-5 text-[var(--muted)]">
          Window · Tabs &amp; Sections · UI Elements
        </p>
        <Link href={section.href} className="hub-btn mt-5 justify-center text-sm">
          <T k="docpage.robloxOpen" /> <ArrowRight size={16} />
        </Link>
      </article>
    );
  }

  // Mục do admin thêm (id lạ): thẻ chung — tiêu đề + mô tả + nút mở link.
  return (
    <article className="hub-card flex flex-col p-5 sm:p-6">
      <span className="grid size-11 place-items-center rounded-xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]">
        <Icon size={20} />
      </span>
      <h2 className="mt-4 text-xl font-black text-[var(--foreground)]">{section.title}</h2>
      <p className="mt-2 flex-1 text-sm leading-6 text-[var(--muted)]">{section.description}</p>
      <Link href={section.href} className="hub-btn mt-5 justify-center text-sm">
        <T k="docpage.openPrefix" /> {section.title} <ArrowRight size={16} />
      </Link>
    </article>
  );
}

export default async function DocsHubPage() {
  const sections = await loadSections();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <header className="night-sky fx-bg-stars relative overflow-hidden rounded-3xl border border-[var(--border-strong)] px-6 py-8 shadow-[var(--elevation-card)] sm:px-8">
        <span aria-hidden className="meteor" style={{ right: "22%", animationDelay: ".9s" }} />
        <span aria-hidden className="meteor" style={{ right: "55%", animationDelay: "2.4s" }} />
        <div className="relative">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-[11px] font-black uppercase tracking-wider text-[var(--primary)]">
            <BookOpen size={13} /> <T k="docpage.hubBadge" />
          </span>
          <h1 className="mt-4 text-3xl font-black text-[var(--foreground)] sm:text-4xl"><T k="docpage.hubTitle" /></h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
            <T k="docpage.hubIntro" />
          </p>
        </div>
      </header>

      {sections.length === 0 ? (
        <p className="hub-card mt-6 p-5 text-sm font-semibold text-[var(--muted)]">
          <T k="docpage.hubEmpty" />
        </p>
      ) : (
        <div className="mt-6 grid items-stretch gap-5 md:grid-cols-3">
          {sections.map((section) => (
            <DocSectionCard key={section.id} section={section} />
          ))}
        </div>
      )}

      <p className="mt-6 flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--muted)]">
        <BookOpen size={16} /> <T k="docpage.hubHelpPrefix" />{" "}
        <Link href="/contact" className="font-bold text-[var(--primary)] underline">
          <T k="docpage.hubHelpLink" /> <ArrowUpRight size={14} className="inline" />
        </Link>{" "}
        <T k="docpage.hubHelpSuffix" /> contact.gumballz@gmail.com.
      </p>
    </main>
  );
}
