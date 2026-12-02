"use client";

import Link from "next/link";
import { ArrowRight, BookOpen, KeyRound, Mail } from "lucide-react";
import KeyLookup from "@/app/components/KeyLookup";
import { useLang, t } from "@/app/components/language";

// Trang kích hoạt bản quyền: kiểm tra trạng thái key + link tới hướng dẫn
// kích hoạt và trang nhận key đã mua.
export default function ActivateContent() {
  const lang = useLang();
  return <main className="min-h-screen bg-[var(--background)] px-4 pb-16 pt-6 sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl">
    <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
      <span aria-hidden className="meteor" style={{ right: "22%", animationDelay: "1s" }} />
      <span aria-hidden className="meteor" style={{ right: "54%", animationDelay: "2.7s" }} />
      <span aria-hidden className="fx-star" style={{ top: "18%", right: "9%", fontSize: 13, animationDelay: ".4s" }} />
      <span aria-hidden className="fx-star" style={{ top: "66%", right: "32%", fontSize: 9, animationDelay: "1.3s" }} />
      <div className="stagger relative flex flex-wrap items-end justify-between gap-5 p-6 sm:p-8">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]"><KeyRound size={13} /> License key</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl"><span className="fx-shimmer">{t(lang, "keys.activate")}</span></h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)] sm:text-base">{t(lang, "keys.activateDesc")}</p>
        </div>
      </div>
    </header>

    <div className="mt-8"><KeyLookup /></div>

    <div className="mt-6 flex flex-wrap gap-3">
      <Link href="/docs?article=key-activation" className="hub-btn-secondary fx-press"><BookOpen size={16} /> {t(lang, "keys.activationGuide")}</Link>
      <Link href="/keys/claim" className="hub-btn fx-press">{t(lang, "keys.claimLink")} <ArrowRight size={16} /></Link>
    </div>

    <p className="mt-5 flex flex-wrap items-center gap-1.5 text-sm text-[var(--muted)]"><Mail size={15} /> {t(lang, "keys.needHelp")} <a href="mailto:contact.gumballz@gmail.com" className="font-medium text-[var(--primary)] hover:underline">contact.gumballz@gmail.com</a> {t(lang, "keys.or")} <Link href="/contact" className="font-medium text-[var(--primary)] hover:underline">{t(lang, "keys.contactPage")}</Link>.</p>
  </div></main>;
}
