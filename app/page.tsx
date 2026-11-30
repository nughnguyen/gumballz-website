import Link from "next/link";
import { ArrowRight, ArrowUpRight, Mail, MessageCircle, BookOpen, UserRound } from "lucide-react";
import { T } from "./components/language";
import HeroCarousel from "./components/HeroCarousel";
import RentApiStrip from "./components/RentApiStrip";
import HomeSearch from "./components/HomeSearch";
import LoginStrip from "./components/LoginStrip";
import FeaturedProducts from "./components/FeaturedProducts";

const contacts = [
  { labelKey: "home.contact.email", value: "contact.gumballz@gmail.com", href: "mailto:contact.gumballz@gmail.com", icon: Mail, tone: "bg-sky-500/10 text-sky-500" },
  { labelKey: "home.contact.support", valueKey: "home.contact.supportOpen", href: "/contact", icon: MessageCircle, tone: "bg-emerald-500/10 text-emerald-500" },
  { labelKey: "home.contact.docs", valueKey: "home.contact.docsSetup", href: "/docs", icon: BookOpen, tone: "bg-amber-500/10 text-amber-500" },
  { labelKey: "home.contact.account", valueKey: "home.contact.accountTrack", href: "/account", icon: UserRound, tone: "bg-violet-500/10 text-violet-500" },
];

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-3.5">
      <HeroCarousel />

      <RentApiStrip />
      </div>

      <HomeSearch />
      <LoginStrip />

      <section aria-labelledby="new-products-title" className="pt-3">
        <FeaturedProducts />
      </section>

      <section aria-labelledby="contact-title" className="chocode-card p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="contact-title" className="flex items-center gap-2 text-lg font-black uppercase tracking-tight text-[var(--foreground)] sm:text-xl">
              <T k="home.contactTitle" /> <span className="size-2 rounded-full bg-[var(--success)]" />
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]"><T k="home.contactSub" /></p>
          </div>
          <Link href="/contact" className="chocode-btn fx-btn text-sm"><T k="home.contactNow" /> <ArrowRight size={16} /></Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {contacts.map(({ labelKey, value, valueKey, href, icon: Icon, tone }) => {
            return (
              <a key={labelKey} href={href} className="group flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-3.5 transition hover:-translate-y-0.5 hover:border-[var(--border-focus)]">
                <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}><Icon size={19} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-[var(--foreground)]"><T k={labelKey} /></span>
                  <span className="block truncate text-xs text-[var(--muted)]">{valueKey ? <T k={valueKey} /> : value}</span>
                </span>
                <ArrowUpRight size={16} className="shrink-0 text-[var(--muted)] transition group-hover:text-[var(--primary)]" />
              </a>
            );
          })}
        </div>
      </section>

    </main>
  );
}
