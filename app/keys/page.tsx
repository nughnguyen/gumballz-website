"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, KeyRound, Laptop, Mail, ShieldCheck, Smartphone, Terminal } from "lucide-react";
import { useLang, t } from "@/app/components/language";

// Trang hub Key: chỉ điều hướng tới 4 mục con (Mod Menu / Roblox / Kích hoạt
// bản quyền (mua license ứng dụng) / Kiểm tra key). Mua key nằm ở
// /keys/mod-menu và /keys/roblox, mua license ứng dụng ở /keys/apps,
// kiểm tra key nằm ở /keys/activate.
export default function KeysHubPage() {
  const lang = useLang();
  const cards = [
    { href: "/keys/mod-menu", icon: Smartphone, title: "Mod Menu", desc: t(lang, "keys.modMenuDesc") },
    { href: "/keys/roblox", icon: Terminal, title: "Roblox", desc: t(lang, "keys.robloxDesc") },
    { href: "/keys/apps", icon: Laptop, title: t(lang, "keys.activate"), desc: t(lang, "keys.appsDesc") },
    { href: "/keys/activate", icon: KeyRound, title: t(lang, "keys.checkKey"), desc: t(lang, "keys.activateDesc") },
  ];
  return <main className="min-h-screen bg-[var(--background)] px-4 pb-16 pt-6 sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl">
    {/* Hero mua key: nền trời sao như các tab acc game; KHÔNG còn breadcrumb
        trong trang (Topbar đã hiện "Trang chủ > Key"). */}
    <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
      <span aria-hidden className="meteor" style={{ right: "22%", animationDelay: "1s" }} />
      <span aria-hidden className="meteor" style={{ right: "54%", animationDelay: "2.7s" }} />
      <span aria-hidden className="fx-star" style={{ top: "18%", right: "9%", fontSize: 13, animationDelay: ".4s" }} />
      <span aria-hidden className="fx-star" style={{ top: "66%", right: "32%", fontSize: 9, animationDelay: "1.3s" }} />
      <div className="stagger relative flex flex-wrap items-end justify-between gap-5 p-6 sm:p-8">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]"><KeyRound size={13} /> License key</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl"><span className="fx-shimmer">{t(lang, "keys.title")}</span></h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)] sm:text-base">{t(lang, "keys.hubSubtitle")}</p>
        </div>
      </div>
    </header>

    <section className="mt-8" aria-labelledby="key-hub-title">
      <h2 id="key-hub-title" className="text-lg font-semibold">{t(lang, "keys.chooseService")}</h2>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ href, icon: Icon, title, desc }) => (
          <Link key={href} href={href} className="hub-card group flex flex-col p-5 transition-colors hover:border-[var(--border-focus)] sm:p-6">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><Icon size={21} /></span>
            <h3 className="mt-4 text-lg font-semibold">{title}</h3>
            <p className="mt-1.5 flex-1 text-sm leading-6 text-[var(--muted)]">{desc}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--primary)]">{t(lang, "keys.openSection")} <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" /></span>
          </Link>
        ))}
      </div>
    </section>

    <p className="mt-5 flex flex-wrap items-center gap-1.5 text-sm text-[var(--muted)]"><Mail size={15} /> {t(lang, "keys.needHelp")} <a href="mailto:contact.gumballz@gmail.com" className="font-medium text-[var(--primary)] hover:underline">contact.gumballz@gmail.com</a> {t(lang, "keys.or")} <Link href="/contact" className="font-medium text-[var(--primary)] hover:underline">{t(lang, "keys.contactPage")}</Link>.</p>

    <section className="mt-6 grid gap-4 md:grid-cols-2">
      <div className="hub-callout hub-callout-info"><div className="flex items-center gap-2 font-semibold"><ShieldCheck size={18} /> {t(lang, "keys.protectTitle")}</div><p className="mt-2 text-sm leading-6 text-[var(--muted)]">{t(lang, "keys.protectDesc")}</p></div>
      <div className="hub-card flex items-center justify-between gap-4 p-5"><div><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{t(lang, "keys.needGuide")}</p><p className="mt-1 text-sm font-medium">{t(lang, "keys.guideDesc")}</p></div><Link href="/docs?article=key-activation" aria-label={t(lang, "keys.guideAria")} className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--surface)] text-[var(--foreground)] ring-1 ring-[var(--border-strong)] transition-colors hover:bg-[var(--item-hover)]"><ArrowRight size={19} /></Link></div>
    </section>
  </div></main>;
}
