import { promises as fs } from "node:fs";
import path from "node:path";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ArrowUpRight, BookOpen, Boxes, Gamepad2, Plug } from "lucide-react";

// Trang hub tài liệu — chia rõ 3 mục, chỉ tổ chức lại, không bịa nội dung:
// (1) Tài liệu API → playground ở /docs/api (giữ nguyên logic, lọc ?platform=).
// (2) Tài liệu mod Minecraft → nội dung sẵn có ở /docs/mc (plugin GumballZPay).
// (3) Tài liệu thư viện Roblox → nội dung sẵn có ở /docs/roblox (GumballZ Library).
// Link cũ trỏ thẳng playground (/docs?platform=…, /docs?endpoint=…, /docs?article=…)
// được chuyển tiếp sang /docs/api giữ nguyên query để không phá link sẵn có.
const LEGACY_PARAMS = ["platform", "endpoint", "article"];

const PLATFORM_LINKS = [
  { key: "tiktok", label: "TikTok API" },
  { key: "chatgpt", label: "ChatGPT API" },
  { key: "gemini", label: "Gemini API" },
  { key: "shopee", label: "Shopee API" },
] as const;

async function getApiStats(): Promise<{ total: number; counts: Record<string, number> }> {
  try {
    const raw = await fs.readFile(path.join(process.cwd(), "public", "data", "chocode-endpoints.json"), "utf8");
    const all = JSON.parse(raw) as { platform: string }[];
    const counts: Record<string, number> = {};
    for (const e of all) counts[e.platform] = (counts[e.platform] || 0) + 1;
    return { total: all.length, counts };
  } catch {
    return { total: 0, counts: {} };
  }
}

export default async function DocsHubPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = (await searchParams) ?? {};
  if (LEGACY_PARAMS.some((k) => params[k] !== undefined)) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (typeof v === "string") qs.set(k, v);
      else if (Array.isArray(v)) v.forEach((item) => qs.append(k, item));
    }
    const suffix = qs.toString();
    redirect(suffix ? `/docs/api?${suffix}` : "/docs/api");
  }

  const { total, counts } = await getApiStats();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <header>
        <h1 className="text-3xl font-black text-[var(--foreground)] sm:text-4xl">Tài liệu</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Tài liệu API, hướng dẫn mod Minecraft và thư viện Roblox của GumballZ Hub — chọn một mục bên dưới để xem.
        </p>
      </header>

      <div className="mt-6 grid items-stretch gap-5 md:grid-cols-3">
        <article className="chocode-card flex flex-col p-5 sm:p-6">
          <span className="grid size-11 place-items-center rounded-xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]">
            <Plug size={20} />
          </span>
          <h2 className="mt-4 text-xl font-black text-[var(--foreground)]">Tài liệu API</h2>
          <p className="mt-2 flex-1 text-sm leading-6 text-[var(--muted)]">
            Tài liệu &amp; chạy thử API Shopee, TikTok, Lazada, Taobao, Muse
            {total > 0 ? ` — ${total.toLocaleString("vi-VN")} endpoint` : ""}, mẫu code đầy đủ, thử trực tiếp trên trình duyệt.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {PLATFORM_LINKS.map((p) => (
              <Link
                key={p.key}
                href={`/docs/api?platform=${p.key}`}
                className="rounded-full bg-[var(--secondary)] px-2.5 py-1 text-xs font-black text-[var(--foreground)] hover:bg-[var(--background)]"
              >
                {p.label}
                {counts[p.key] ? ` (${counts[p.key]})` : ""}
              </Link>
            ))}
          </div>
          <Link href="/docs/api" className="chocode-btn mt-5 justify-center text-sm">
            Mở Tài liệu API <ArrowRight size={16} />
          </Link>
        </article>

        <article className="chocode-card flex flex-col p-5 sm:p-6">
          <span className="grid size-11 place-items-center rounded-xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]">
            <Boxes size={20} />
          </span>
          <h2 className="mt-4 text-xl font-black text-[var(--foreground)]">Tài liệu mod Minecraft</h2>
          <p className="mt-2 flex-1 text-sm leading-6 text-[var(--muted)]">
            Hướng dẫn cài đặt plugin GumballZPay cho máy chủ PaperMC, thiết lập kết nối thanh toán, dùng lệnh và xử lý các vấn đề thường gặp.
          </p>
          <p className="mt-4 text-xs font-bold leading-5 text-[var(--muted)]">
            Yêu cầu · Cài đặt · Cấu hình · Lệnh · Thanh toán · Xử lý sự cố
          </p>
          <Link href="/docs/mc" className="chocode-btn mt-5 justify-center text-sm">
            Mở tài liệu Minecraft <ArrowRight size={16} />
          </Link>
        </article>

        <article className="chocode-card flex flex-col p-5 sm:p-6">
          <span className="grid size-11 place-items-center rounded-xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]">
            <Gamepad2 size={20} />
          </span>
          <h2 className="mt-4 text-xl font-black text-[var(--foreground)]">Tài liệu thư viện Roblox</h2>
          <p className="mt-2 flex-1 text-sm leading-6 text-[var(--muted)]">
            GumballZ Library v1.0.0 — thư viện UI cho Roblox Scripters: tạo Window với Key System, Tab &amp; Section, và các UI Element (Toggle, Slider, Dropdown, Keybind…).
          </p>
          <p className="mt-4 text-xs font-bold leading-5 text-[var(--muted)]">
            Window · Tabs &amp; Sections · UI Elements
          </p>
          <Link href="/docs/roblox" className="chocode-btn mt-5 justify-center text-sm">
            Mở tài liệu Roblox <ArrowRight size={16} />
          </Link>
        </article>
      </div>

      <p className="mt-6 flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--muted)]">
        <BookOpen size={16} /> Cần hỗ trợ thêm? Liên hệ qua{" "}
        <Link href="/contact" className="font-bold text-[var(--primary)] underline">
          trang liên hệ <ArrowUpRight size={14} className="inline" />
        </Link>{" "}
        hoặc email contact.gumballz@gmail.com.
      </p>
    </main>
  );
}
