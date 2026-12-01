import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Dices, Gamepad2, ShoppingBag, Users } from "lucide-react";
import { T } from "@/app/components/language";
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
// Giao diện: hero trời sao + 3 thẻ lớn, mỗi thẻ có dải màu riêng đúng bản
// sắc của trang con nó dẫn tới (acc riêng xanh dương, túi mù xanh→tím,
// acc cộng đồng ngọc lục) — toàn bộ thẻ là một link, không còn nút riêng.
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

// Dải màu theo id mục — khớp bản sắc 3 trang con (xem hero của từng trang).
const SECTION_ACCENT: Record<string, { banner: string; tile: string; text: string }> = {
  "acc-game": {
    banner: "from-[#0077B6] to-[#00B4D8]",
    tile: "bg-white/15 text-white",
    text: "text-[#0077B6] dark:text-[#48CAE4]",
  },
  "tui-mu": {
    banner: "from-[#0077B6] via-[#7c3aed] to-[#a855f7]",
    tile: "bg-white/15 text-white",
    text: "text-[#7c3aed] dark:text-[#a78bfa]",
  },
  "cong-dong": {
    banner: "from-[#059669] to-[#10b981]",
    tile: "bg-white/15 text-white",
    text: "text-[#059669] dark:text-[#34d399]",
  },
};
const DEFAULT_ACCENT = {
  banner: "from-[#0077B6] to-[#00B4D8]",
  tile: "bg-white/15 text-white",
  text: "text-[var(--primary)]",
};

function GameAccountCard({ section }: { section: CmsGameAccountSection }) {
  const Icon =
    (SECTION_ICONS as Record<string, (typeof SECTION_ICONS)[keyof typeof SECTION_ICONS]>)[
      section.icon ?? ""
    ] ?? Gamepad2;
  const accent = SECTION_ACCENT[section.id] ?? DEFAULT_ACCENT;
  return (
    <Link href={section.href} className="hub-card group block overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-focus">
      {/* Dải màu trên: icon lớn + vệt sáng trang trí. */}
      <div className={`relative flex h-28 items-center justify-between overflow-hidden bg-gradient-to-br ${accent.banner} px-5 sm:h-32`}>
        <span aria-hidden className="absolute -right-8 -top-10 size-40 rounded-full bg-white/15 blur-2xl" />
        <span aria-hidden className="absolute -bottom-12 left-1/3 size-28 rounded-full bg-white/10 blur-2xl" />
        <span className={`relative grid size-14 shrink-0 place-items-center rounded-2xl ${accent.tile} shadow-[var(--elevation-card)] ring-1 ring-white/30 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 motion-reduce:transform-none`}>
          <Icon size={28} />
        </span>
        <span aria-hidden className="relative grid size-9 place-items-center rounded-full bg-white/15 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100 motion-reduce:transition-none">
          <ArrowUpRight size={18} />
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h2 className="text-xl font-black text-[var(--foreground)]">{section.title}</h2>
        <p className="mt-2 flex-1 text-sm leading-6 text-[var(--muted)]">{section.description}</p>
        <span className={`mt-5 inline-flex items-center gap-2 text-sm font-black ${accent.text}`}>
          <T k="gameacc.openSection" v={{ title: section.title }} />
          <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transform-none" />
        </span>
      </div>
    </Link>
  );
}

export default async function GameAccountsHubPage() {
  const sections = await loadSections();

  return (
    <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 md:px-10">
      <div className="mx-auto max-w-7xl">
        {/* Hero trời sao — cùng ngôn ngữ với 3 trang con. */}
        <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
          <span aria-hidden className="meteor" style={{ right: "24%", animationDelay: ".8s" }} />
          <span aria-hidden className="meteor" style={{ right: "52%", animationDelay: "2.6s" }} />
          <span aria-hidden className="fx-star" style={{ top: "16%", right: "10%", fontSize: 14, animationDelay: ".4s" }} />
          <span aria-hidden className="fx-star" style={{ top: "64%", right: "34%", fontSize: 10, animationDelay: "1.5s" }} />
          <div className="stagger relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]">
                <Gamepad2 size={13} /> <T k="gameacc.hubTitle" />
              </p>
              <h1 className="mt-3 text-4xl font-black tracking-tight text-[var(--foreground)] sm:text-5xl">
                <span className="fx-shimmer"><T k="gameacc.hubTitle" /></span>
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)] sm:text-base">
                <T k="gameacc.hubSub" />
              </p>
            </div>
            <div aria-hidden className="relative hidden h-40 w-60 lg:block">
              <div className="fx-lift absolute right-4 top-0 grid size-24 place-items-center rounded-3xl bg-gradient-to-br from-[#0077B6] to-[#00B4D8] text-white shadow-[var(--elevation-card-hover)] ring-1 ring-white/30"><Gamepad2 size={44} /></div>
              <div className="absolute bottom-4 left-2 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-[#0077B6] via-[#7c3aed] to-[#a855f7] text-white shadow-[var(--elevation-card)] ring-1 ring-white/30" style={{ animation: "hero-fade .6s .15s ease both" }}><Dices size={26} /></div>
              <div className="absolute bottom-0 right-12 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-[#059669] to-[#10b981] text-white shadow-[var(--elevation-card)] ring-1 ring-white/30" style={{ animation: "hero-fade .6s .3s ease both" }}><Users size={26} /></div>
            </div>
          </div>
        </header>

        {sections.length === 0 ? (
          <div className="hub-card mt-7 flex flex-col items-center justify-center px-6 py-12 text-center">
            <Gamepad2 size={32} className="text-[var(--primary)]" />
            <p className="mt-3 text-sm font-bold text-[var(--muted)]"><T k="gameacc.hubEmpty" /></p>
          </div>
        ) : (
          <div className="stagger mt-7 grid items-stretch gap-5 md:grid-cols-3">
            {sections.map((section) => (
              <GameAccountCard key={section.id} section={section} />
            ))}
          </div>
        )}

        {/* Hỗ trợ: thẻ liên hệ thay cho dòng chữ lẻ trước đây. */}
        <section className="hub-card mt-7 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <p className="flex items-center gap-2 text-sm font-semibold text-[var(--muted)]">
            <BookOpen size={16} className="shrink-0 text-[var(--primary)]" />
            <span>
              <T k="gameacc.hubHelp" />{" "}
              <Link href="/contact" className="font-bold text-[var(--primary)] underline">
                <T k="gameacc.hubContact" /> <ArrowUpRight size={14} className="inline" />
              </Link>{" "}
              <T k="gameacc.hubEmail" />
            </span>
          </p>
          <Link href="/contact" className="hub-btn shrink-0 justify-center text-sm">
            <T k="gameacc.hubContact" /> <ArrowRight size={16} />
          </Link>
        </section>
      </div>
    </main>
  );
}
