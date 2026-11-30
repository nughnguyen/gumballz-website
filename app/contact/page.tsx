import Link from "next/link";
import { ArrowRight, BookOpen, CircleHelp, Clock, CreditCard, Mail, MessageCircle, PackageCheck, Send, Users } from "lucide-react";
import { getCmsSettings } from "@/app/lib/cms";
import { T } from "@/app/components/language";
import CopyEmailButton from "./CopyEmailButton";

const topics = [
  { icon: CreditCard, titleKey: "contact.topicPaymentTitle", textKey: "contact.topicPaymentText", href: "/account", labelKey: "contact.topicPaymentLabel", color: "bg-[var(--primary-light)] text-[var(--primary)]" },
  { icon: PackageCheck, titleKey: "contact.topicProductTitle", textKey: "contact.topicProductText", href: "/keys", labelKey: "contact.topicProductLabel", color: "bg-[var(--primary)] text-[var(--primary-foreground)]" },
  { icon: BookOpen, titleKey: "contact.topicGuideTitle", textKey: "contact.topicGuideText", href: "/docs", labelKey: "contact.topicGuideLabel", color: "bg-[var(--primary-light)] text-[var(--primary)]" },
];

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

export default async function ContactPage() {
  const settings = await getCmsSettings(["support_email", "discord_url", "telegram_url", "zalo_url"]);
  const email = cmsContactText(settings["support_email"], "email") ?? "contact.gumballz@gmail.com";
  // CMS có giá trị thì dùng CMS; trống thì giữ env hiện tại (chưa cấu hình → "Liên kết chưa được cấu hình" như cũ).
  const pickUrl = (key: string, env?: string) => cmsContactText(settings[key], "url") ?? env;
  const communities = [
    { titleKey: "contact.discordTitle", descKey: "contact.discordDesc", href: pickUrl("discord_url", process.env.NEXT_PUBLIC_DISCORD_URL), icon: Users, color: "bg-[var(--primary-light)] text-[var(--primary)]" },
    { titleKey: "contact.telegramTitle", descKey: "contact.telegramDesc", href: pickUrl("telegram_url", process.env.NEXT_PUBLIC_TELEGRAM_URL), icon: Send, color: "bg-[var(--primary)] text-[var(--primary-foreground)]" },
    { titleKey: "contact.zaloTitle", descKey: "contact.zaloDesc", href: pickUrl("zalo_url", process.env.NEXT_PUBLIC_ZALO_URL), icon: MessageCircle, color: "bg-[var(--secondary)] text-[var(--primary)]" },
  ];
  return <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 text-[var(--foreground)] md:px-10"><div className="mx-auto max-w-6xl">
    <header className="relative overflow-hidden rounded-[1.75rem] border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-10 shadow-[var(--elevation-card)] sm:px-10 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-[var(--primary)] opacity-15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-10 size-56 rounded-full bg-[#00B4D8] opacity-15 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ backgroundImage: "radial-gradient(rgba(0,119,182,.16) 1px, transparent 1px)", backgroundSize: "22px 22px", maskImage: "linear-gradient(180deg, black, transparent 70%)", WebkitMaskImage: "linear-gradient(180deg, black, transparent 70%)" }} />
      <div className="hero-slide-in relative">
        <span className="neo-badge bg-[var(--primary-light)]"><MessageCircle size={15} /> <T k="contact.heroBadge" /></span>
        <h1 className="mt-5 max-w-4xl text-4xl font-black uppercase leading-[1.12] tracking-[-.05em] sm:text-5xl md:text-6xl"><T k="contact.heroTitleA" /> <span className="bg-[var(--primary-light)] px-2 box-decoration-clone py-[0.25em] leading-[1.2]"><T k="contact.heroTitleB" /></span></h1>
        <p className="mt-5 max-w-2xl text-base font-semibold leading-7 text-[var(--muted)]"><T k="contact.heroSub" /></p>
        <div className="mt-7 flex flex-wrap gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--background)] px-3.5 py-2 text-sm font-bold"><Clock size={15} className="shrink-0 text-[var(--primary)]" /><T k="home.contactSub" /></span>
          <a href={`mailto:${email}`} className="inline-flex items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--background)] px-3.5 py-2 text-sm font-bold transition hover:border-[var(--border-focus)]"><Mail size={15} className="shrink-0 text-[var(--primary)]" /><span className="break-all">{email}</span></a>
        </div>
      </div>
    </header>

    <section className="mt-12">
      <div className="mb-5"><p className="text-xs font-black uppercase tracking-[.18em] text-[var(--primary)]"><T k="contact.communityLabel" /></p><h2 className="mt-2 text-2xl font-black sm:text-3xl"><T k="contact.connectTitle" /></h2></div>
      <div className="grid gap-4 md:grid-cols-3">{communities.map(({titleKey,descKey,href,icon:Icon,color})=><article key={titleKey} className="neo-card group relative flex min-h-56 flex-col overflow-hidden bg-[var(--surface)] p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-[var(--primary-light)] blur-2xl" />
        <span className={`relative grid size-12 place-items-center rounded-2xl border border-[var(--border-strong)] ${color} shadow-[var(--elevation-card)]`}><Icon size={21}/></span>
        <h3 className="relative mt-5 text-lg font-black"><T k={titleKey} /></h3>
        <p className="relative mt-1.5 text-sm font-medium leading-6 text-[var(--muted)]"><T k={descKey} /></p>
        {href?<a href={href} target="_blank" rel="noreferrer" className="relative mt-auto inline-flex items-center gap-2 pt-5 text-sm font-black text-[var(--primary)]"><span className="underline underline-offset-4"><T k="contact.openLink" /></span><ArrowRight size={16} className="transition-transform group-hover:translate-x-1"/></a>:<span className="relative mt-auto pt-5"><span className="inline-flex rounded-full bg-[var(--background)] px-3 py-1.5 text-xs font-bold text-[var(--muted)]"><T k="contact.linkNotConfigured" /></span></span>}
      </article>)}</div>
    </section>

    <section className="mt-12">
      <div className="mb-5"><p className="text-xs font-black uppercase tracking-[.18em] text-[var(--primary)]"><T k="contact.topicsLabel" /></p><h2 className="mt-2 text-2xl font-black sm:text-3xl"><T k="contact.topicsTitle" /></h2></div>
      <div className="grid gap-4 md:grid-cols-3">{topics.map(({icon:Icon,titleKey,textKey,href,labelKey,color}, i)=><article key={titleKey} className="neo-card group relative flex min-h-64 flex-col bg-[var(--surface)] p-6">
        <span aria-hidden="true" className="absolute right-5 top-5 font-mono text-xs font-bold text-[var(--muted)]">0{i + 1}</span>
        <span className={`grid size-12 place-items-center rounded-2xl border border-[var(--border-strong)] ${color} shadow-[var(--elevation-card)]`}><Icon size={21}/></span>
        <h2 className="mt-5 text-xl font-black"><T k={titleKey} /></h2>
        <p className="mt-2 text-sm font-medium leading-6 text-[var(--muted)]"><T k={textKey} /></p>
        <Link href={href} className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-black text-[var(--primary)]"><span className="underline underline-offset-4"><T k={labelKey} /></span><ArrowRight size={16} className="transition-transform group-hover:translate-x-1"/></Link>
      </article>)}</div>
    </section>

    <section className="relative mt-8 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--elevation-card)] sm:p-8">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5" style={{ background: "linear-gradient(90deg,#0077B6,#00B4D8,#48CAE4)" }} />
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 size-48 rounded-full bg-[var(--primary)] opacity-10 blur-3xl" />
      <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
        <div>
          <div className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-2xl border border-[var(--border-strong)] bg-[var(--primary-light)] text-[var(--primary)] shadow-[var(--elevation-card)]"><Mail size={19}/></span><h2 className="text-2xl font-black"><T k="contact.emailTitle" /></h2></div>
          <p className="mt-3 max-w-2xl text-sm font-semibold leading-6 text-[var(--muted)]"><T k="contact.emailDesc" /></p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <a href={`mailto:${email}`} className="break-all rounded-full border border-[var(--border-strong)] bg-[var(--background)] px-3.5 py-2 font-mono text-sm font-bold transition hover:border-[var(--border-focus)]">{email}</a>
            <CopyEmailButton email={email} />
          </div>
        </div>
        <a href={`mailto:${email}?subject=GumballZ%20Hub%20Support`} className="neo-button w-fit"><Mail size={17}/> <T k="contact.composeEmail" /></a>
      </div>
    </section>

    <aside className="mt-6 flex items-start gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 shadow-[var(--elevation-card)]">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><CircleHelp size={18} /></span>
      <p className="text-sm font-semibold leading-6"><T k="contact.helpPrefix" /> <Link href="/docs" className="font-black text-[var(--primary)] underline underline-offset-4"><T k="contact.helpDocsLink" /></Link><T k="contact.helpMid" /> <Link href="/privacy" className="font-black text-[var(--primary)] underline underline-offset-4"><T k="contact.helpPrivacyLink" /></Link> <T k="contact.helpAnd" /> <Link href="/terms" className="font-black text-[var(--primary)] underline underline-offset-4"><T k="contact.helpTermsLink" /></Link>.</p>
    </aside>
  </div></main>;
}
