"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, MessageCircle, MessagesSquare, PenLine, Search, Users } from "lucide-react";
import HeroCarousel, { FORUM_SLIDES } from "../components/HeroCarousel";
import { useToast } from "../components/Toast";
import NewPostDialog from "../components/NewPostDialog";
import { t, useLang } from "../components/language";

const CATEGORIES = ["Tất cả", "Tool & Script", "Key bản quyền", "Coiz", "Tài khoản game", "Thảo luận chung"];

const CAT_KEY: Record<string, string> = { "Tất cả": "forum.catAll", "Key bản quyền": "forum.catKeys", "Tài khoản game": "forum.catGameAccounts", "Thảo luận chung": "forum.catGeneral" };

export default function ForumPage() {
  const lang = useLang();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [postOpen, setPostOpen] = useState(false);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <HeroCarousel slides={FORUM_SLIDES} label={t(lang, "forum.heroLabel")} />

      <section aria-label={t(lang, "forum.searchLabel")} className="chocode-card p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="relative flex-1">
            <span className="sr-only">{t(lang, "forum.searchLabel")}</span>
            <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
              placeholder={t(lang, "forum.searchPlaceholder")}
              className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] pl-10 pr-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
            />
          </label>
          <button
            type="button"
            onClick={() => setPostOpen(true)}
            className="neo-button h-11 shrink-0 justify-center"
          >
            <PenLine size={17} /> {t(lang, "forum.newPost")}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t(lang, "forum.filterLabel")}>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={`h-9 rounded-full border px-3.5 text-xs font-bold transition ${
                category === c
                  ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                  : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary)]"
              }`}
            >
              {CAT_KEY[c] ? t(lang, CAT_KEY[c]) : c}
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs font-semibold text-[var(--muted)]">{t(lang, "forum.stats")}</p>
      </section>

      <section aria-label={t(lang, "forum.online")} className="chocode-card flex items-center gap-3 p-4 sm:p-5">
        <span className="relative flex size-3 shrink-0">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex size-3 rounded-full bg-emerald-500" />
        </span>
        <h2 className="text-sm font-black text-[var(--foreground)]">{t(lang, "forum.online")}</h2>
        <span className="rounded-full bg-[var(--primary-light)] px-2.5 py-0.5 text-xs font-black text-[var(--primary)]">0</span>
        <p className="text-sm text-[var(--muted)]">{t(lang, "forum.noOnline")}</p>
      </section>

      <section aria-label={t(lang, "forum.postListLabel")} className="chocode-card flex flex-col items-center p-10 text-center sm:p-14">
        <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
          <MessagesSquare size={30} />
        </span>
        <h2 className="mt-5 text-2xl font-black text-[var(--foreground)]">{t(lang, "forum.emptyTitle")}</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
          {query || category !== "Tất cả"
            ? t(lang, "forum.emptyNoMatch")
            : t(lang, "forum.emptyWaiting")}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/docs" className="neo-button">
            <BookOpen size={17} /> {t(lang, "forum.viewDocs")}
          </Link>
          <Link href="/contact" className="neo-button-secondary">
            <MessageCircle size={17} /> {t(lang, "forum.contactSupport")}
          </Link>
        </div>
      </section>
      <NewPostDialog open={postOpen} onClose={() => setPostOpen(false)} />
    </main>
  );
}
