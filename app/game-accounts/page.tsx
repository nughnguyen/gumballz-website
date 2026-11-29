import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Dices, Gamepad2, ShoppingBag, Users } from "lucide-react";
import {
  DEFAULT_GAME_ACCOUNT_SECTIONS,
  getCmsSettings,
  type CmsGameAccountSection,
} from "@/app/lib/cms";

// Trang hub Tài khoản game — kiểu trang hub /docs: các thẻ mục con dẫn tới
// trang list thật (acc riêng, túi mù, acc cộng đồng). Vòng quay may mắn
// KHÔNG vào hub — đã có mục riêng trên sidebar → /lucky-wheel.
// Nguồn dữ liệu: CMS (cms_game_accounts), lỗi/trống → fallback
// DEFAULT_GAME_ACCOUNT_SECTIONS (3 mục thật, chép y nguyên tiêu đề/mô tả/
// link của 3 card đặc biệt từng nằm ở /store).
export const dynamic = "force-dynamic";

async function loadSections(): Promise<CmsGameAccountSection[]> {
  try {
    const settings = await getCmsSettings(["cms_game_accounts"]);
    const raw = settings["cms_game_accounts"] as { sections?: unknown } | undefined;
    if (raw && Array.isArray(raw.sections)) {
      return (raw.sections as CmsGameAccountSection[]).filter((s) => s.visible !== false);
    }
  } catch {
    // Rơi xuống fallback cứng bên dưới — không bao giờ crash.
  }
  return DEFAULT_GAME_ACCOUNT_SECTIONS;
}

const SECTION_ICONS = { Gamepad2, ShoppingBag, Users, Dices, BookOpen } as const;

function GameAccountCard({ section }: { section: CmsGameAccountSection }) {
  const Icon =
    (SECTION_ICONS as Record<string, (typeof SECTION_ICONS)[keyof typeof SECTION_ICONS]>)[
      section.icon ?? ""
    ] ?? Gamepad2;
  return (
    <article className="chocode-card flex flex-col p-5 sm:p-6">
      <span className="grid size-11 place-items-center rounded-xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]">
        <Icon size={20} />
      </span>
      <h2 className="mt-4 text-xl font-black text-[var(--foreground)]">{section.title}</h2>
      <p className="mt-2 flex-1 text-sm leading-6 text-[var(--muted)]">{section.description}</p>
      <Link href={section.href} className="chocode-btn mt-5 justify-center text-sm">
        Mở {section.title} <ArrowRight size={16} />
      </Link>
    </article>
  );
}

export default async function GameAccountsHubPage() {
  const sections = await loadSections();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <Link href="/store" className="text-sm font-black text-[var(--primary)]">
        ← Cửa hàng
      </Link>
      <header className="mt-4">
        <h1 className="text-3xl font-black text-[var(--foreground)] sm:text-4xl">Tài khoản game</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Acc game riêng, túi mù tài khoản và acc cộng đồng của GumballZ Hub — chọn một mục bên dưới để xem.
        </p>
      </header>

      {sections.length === 0 ? (
        <p className="chocode-card mt-6 p-5 text-sm font-semibold text-[var(--muted)]">
          Chưa có mục tài khoản game nào. Vui lòng quay lại sau.
        </p>
      ) : (
        <div className="mt-6 grid items-stretch gap-5 md:grid-cols-3">
          {sections.map((section) => (
            <GameAccountCard key={section.id} section={section} />
          ))}
        </div>
      )}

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
