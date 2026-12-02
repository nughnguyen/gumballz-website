"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, KeyRound, Laptop, Mail, Smartphone, Terminal } from "lucide-react";
import KeyLookup from "@/app/components/KeyLookup";
import { useLang, t } from "@/app/components/language";

// Trang kích hoạt bản quyền: kiểm tra trạng thái key + link tới hướng dẫn
// kích hoạt và trang nhận key đã mua.
export default function ActivateContent() {
  const lang = useLang();
  const buyLinks = [
    { href: "/keys/mod-menu", icon: Smartphone, title: "Mod Menu" },
    { href: "/keys/roblox", icon: Terminal, title: "Roblox" },
    { href: "/keys/apps", icon: Laptop, title: t(lang, "keys.activate") },
  ];
  return <main className="min-h-screen bg-[var(--background)] px-4 pb-16 pt-6 sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl">
    <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
      <span aria-hidden className="meteor" style={{ right: "22%", animationDelay: "1s" }} />
      <span aria-hidden className="meteor" style={{ right: "54%", animationDelay: "2.7s" }} />
      <span aria-hidden className="fx-star" style={{ top: "18%", right: "9%", fontSize: 13, animationDelay: ".4s" }} />
      <span aria-hidden className="fx-star" style={{ top: "66%", right: "32%", fontSize: 9, animationDelay: "1.3s" }} />
      <div className="stagger relative flex flex-col gap-4 p-6 sm:p-8">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]"><KeyRound size={13} /> License key</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl"><span className="fx-shimmer">{t(lang, "keys.activate")}</span></h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">{t(lang, "keys.activateDesc")}</p>
        </div>
        <p className="inline-flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/25">{t(lang, "keys.activateSteps")}</p>
      </div>
    </header>

    <div className="stagger mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div><KeyLookup /></div>

      <aside className="hub-card h-fit p-5 sm:p-6" aria-label={t(lang, "keys.noKeyTitle")}>
        <h2 className="text-base font-bold">{t(lang, "keys.noKeyTitle")}</h2>
        <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{t(lang, "keys.noKeyDesc")}</p>
        <ul className="mt-4 space-y-2">
          {buyLinks.map(({ href, icon: Icon, title }) => (
            <li key={href}>
              <Link href={href} className="group flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold transition-colors hover:border-[var(--border-focus)] hover:bg-[var(--item-hover)]">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><Icon size={18} /></span>
                <span className="min-w-0 flex-1">{title}</span>
                <ArrowRight size={16} className="shrink-0 text-[var(--muted)] transition-transform group-hover:translate-x-0.5" />
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-5 flex flex-col gap-2.5 border-t border-[var(--border-strong)] pt-5">
          <Link href="/keys/claim" className="hub-btn w-full">{t(lang, "keys.claimLink")} <ArrowRight size={16} /></Link>
          <Link href="/docs?article=key-activation" className="hub-btn-secondary w-full"><BookOpen size={16} /> {t(lang, "keys.activationGuide")}</Link>
        </div>
      </aside>
    </div>

    <p className="mt-5 flex flex-wrap items-center gap-1.5 text-sm text-[var(--muted)]"><Mail size={15} /> {t(lang, "keys.needHelp")} <a href="mailto:contact.gumballz@gmail.com" className="font-medium text-[var(--primary)] hover:underline">contact.gumballz@gmail.com</a> {t(lang, "keys.or")} <Link href="/contact" className="font-medium text-[var(--primary)] hover:underline">{t(lang, "keys.contactPage")}</Link>.</p>
  </div></main>;
}
