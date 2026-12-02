"use client";

import { useEffect, useState, type ComponentType } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bot, Box, Globe, Search, Search as SearchIcon, Wrench, Zap } from "lucide-react";
import { fetchCmsSettings, type CmsHomeAction } from "@/app/lib/cms";
import { supabase } from "@/app/utils/supabaseClient";
import { useLang, t } from "./language";

export type { CmsHomeAction } from "@/app/lib/cms";
export type CmsHomeActions = { title: string; titleEn?: string; actions: CmsHomeAction[] };

// Nội dung cứng hiện tại — chép y nguyên nhãn/link. Màu icon theo vị trí,
// đo từ SVG gốc (a.css/b.css + home.html):
// Tool/Script #22C55E, Website #00D8FF, MMO Tool #F59E0B, Bot #5865F2,
// Automation #ff4f5e, Khác #3B82F6. Ô icon nền bg-background như gốc.
export const DEFAULT_HOME_ACTIONS: CmsHomeActions = {
  title: "Bạn cần làm gì hôm nay?",
  actions: [
    { label: "Tool / Script", href: "/orders/new", icon: "box" },
    { label: "Website / Web App", href: "/orders/new", icon: "globe" },
    { label: "MMO Tool", href: "/orders/new", icon: "wrench" },
    { label: "Bot (Chat/Discord)", href: "/orders/new", icon: "bot" },
    { label: "Automation", href: "/orders/new", icon: "zap" },
    { label: "Khác", href: "/orders/new", icon: "search" },
  ],
};

type HomeActionIcon = ComponentType<{ size?: number | string; className?: string }>;

const HOME_ACTION_ICONS: Record<string, HomeActionIcon> = {
  box: Box,
  globe: Globe,
  wrench: Wrench,
  bot: Bot,
  zap: Zap,
  search: SearchIcon,
};

const HOME_ACTION_COLORS = [
  "text-green-500",
  "text-cyan-400",
  "text-amber-500",
  "text-indigo-500",
  "text-rose-500",
  "text-blue-500",
];

function isCmsHomeAction(v: unknown): v is CmsHomeAction {
  return !!v && typeof v === "object" && typeof (v as Record<string, unknown>).label === "string" && typeof (v as Record<string, unknown>).href === "string";
}

function parseCmsHomeActions(value: unknown): CmsHomeActions | null {
  if (Array.isArray(value)) {
    const actions = value.filter(isCmsHomeAction);
    return actions.length > 0 ? { ...DEFAULT_HOME_ACTIONS, actions } : null;
  }
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  const actions = Array.isArray(v.actions) ? v.actions.filter(isCmsHomeAction) : [];
  if (actions.length === 0) return null;
  return {
    title: typeof v.title === "string" && v.title.trim() ? v.title : DEFAULT_HOME_ACTIONS.title,
    titleEn: typeof v.titleEn === "string" ? v.titleEn : undefined,
    actions,
  };
}

export default function HomeSearch() {
  const router = useRouter();
  const lang = useLang();
  const [q, setQ] = useState("");
  const [cmsActions, setCmsActions] = useState<CmsHomeActions | null>(null);
  // Dòng mời đăng nhập chỉ hiện khi CHƯA đăng nhập (user chốt 02/12). Trước
  // đây giữ y hệt mẫu gốc Chocode nên hiện cả khi đã đăng nhập (quirk bên họ).
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) setLoggedIn(!!data.session);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setLoggedIn(!!session);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;
    void fetchCmsSettings(["cms_home_actions"]).then((settings) => {
      if (!active) return;
      const parsed = parseCmsHomeActions(settings["cms_home_actions"]);
      if (parsed) setCmsActions(parsed);
    });
    return () => {
      active = false;
    };
  }, []);

  const data = cmsActions ?? DEFAULT_HOME_ACTIONS;
  const actions = data.actions.filter((a) => !a.hidden);
  const title = lang === "en" && data.titleEn ? data.titleEn : data.title;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    router.push(q.trim() ? `/store?q=${encodeURIComponent(q.trim())}` : "/store");
  }

  return (
    <section className="night-sky relative overflow-hidden rounded-2xl px-5 py-6 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)] sm:px-6">
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="night-stars absolute inset-0" />
        <div className="night-stars night-stars-far absolute inset-0" />
        <span className="meteor" style={{ left: "12%", animationDelay: "0s", animationDuration: "6.5s" }} />
        <span className="meteor" style={{ left: "28%", animationDelay: "2.4s", animationDuration: "8s" }} />
        <span className="meteor" style={{ left: "44%", animationDelay: "5.1s", animationDuration: "7s" }} />
        <span className="meteor" style={{ left: "58%", animationDelay: "1.2s", animationDuration: "9s" }} />
        <span className="meteor" style={{ left: "72%", animationDelay: "3.8s", animationDuration: "6s" }} />
        <span className="meteor" style={{ left: "86%", animationDelay: "6.6s", animationDuration: "7.5s" }} />
        <span className="meteor" style={{ left: "97%", animationDelay: "4.4s", animationDuration: "8.5s" }} />
      </div>
      <div className="relative">
        <h2 className="text-shine w-fit text-balance text-lg font-semibold">{title}</h2>
        <form role="search" onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">{t(lang, "home.searchSr")}</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder={t(lang, "home.searchSr")} className="h-11 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-3 text-base text-foreground outline-none transition-shadow placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm" />
          </label>
          <button type="submit" className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-button-hover md:h-10">{t(lang, "home.searchBtn")}</button>
        </form>
        {loggedIn === false && (
          <p className="mt-3 text-sm text-muted">
            {t(lang, "home.searchLogin")}{" "}
            <Link href="/login" className="font-bold text-primary underline underline-offset-2">{t(lang, "home.searchLoginLink")}</Link>
          </p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {actions.map((a, i) => {
            const Icon = HOME_ACTION_ICONS[a.icon] ?? SearchIcon;
            const color = HOME_ACTION_COLORS[i % HOME_ACTION_COLORS.length];
            const label = lang === "en" && a.labelEn ? a.labelEn : a.label;
            return (
              <a key={`${a.href}|${a.label}`} href={a.href} className="group flex items-center gap-2.5 rounded-xl border border-border-strong bg-surface p-2 outline-none transition-colors hover:bg-button-hover">
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg bg-background ${color}`}><Icon size={16} className="transition-transform duration-200 group-hover:scale-110" /></span>
                <span className="min-w-0 truncate text-sm font-medium text-foreground">{label}</span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
