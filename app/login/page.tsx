"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail, ShieldCheck, Wallet, Zap } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { GoogleIcon } from "../components/GoogleIcon";
import { t, useLang } from "../components/language";

const FEATURES = [
  { icon: Zap, key: "auth.loginFeatAuto" },
  { icon: Wallet, key: "auth.loginFeatWallet" },
  { icon: ShieldCheck, key: "auth.loginFeatSafe" },
] as const;

export default function LoginPage() {
  const lang = useLang();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) { setMessage(t(lang, "auth.loginFailed")); return; }
    const next = new URLSearchParams(location.search).get("next");
    const destination = next ? new URL(next, location.origin) : null;
    const validNext = destination?.origin === location.origin ? destination.pathname + destination.search + destination.hash : null;
    if (validNext && !validNext.startsWith("/admin")) { location.assign(validNext); return; }
    const adminCheck = await fetch("/api/admin/session", { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, cache: "no-store" });
    location.assign(adminCheck.ok ? "/admin" : "/account");
  }

  async function loginWithGoogle() {
    setGoogleBusy(true); setMessage("");
    const next = new URLSearchParams(location.search).get("next");
    const callback = new URL("/auth/callback", location.origin);
    if (next) callback.searchParams.set("next", next);
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback.toString() } });
    if (error) { setGoogleBusy(false); setMessage(t(lang, "auth.googleFailed")); }
  }

  return (
    <main className="grid min-h-[85vh] place-items-center px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-border-strong bg-surface shadow-[0_24px_60px_-12px_rgba(3,4,94,.35)] md:grid-cols-[1fr_1.1fr]">
        {/* Panel thương hiệu */}
        <aside className="relative flex flex-col justify-between overflow-hidden bg-[linear-gradient(160deg,#03045E_0%,#023E8A_55%,#0077B6_100%)] p-7 text-white sm:p-10">
          <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 size-64 rounded-full bg-[#48CAE4]/30 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-10 size-72 rounded-full bg-[#00B4D8]/25 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[.12] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:22px_22px]" />
          <div className="relative">
            <Link href="/" className="flex items-center gap-3">
              <Image src="/logo.png" alt="GumballZ Hub" width={44} height={44} priority className="size-11 select-none rounded-xl bg-white/95 p-1 shadow-lg" />
              <span className="text-lg font-black tracking-tight">GUMBALLZ <span className="text-[#90E0EF]">HUB</span></span>
            </Link>
            <h1 className="mt-10 max-w-sm text-3xl font-black leading-[1.08] tracking-tight sm:text-4xl">
              {t(lang, "auth.loginHeroTitle")}
            </h1>
            <p className="mt-4 max-w-sm text-sm font-medium leading-6 text-white/80">
              {t(lang, "auth.loginHeroSub")}
            </p>
          </div>
          <ul className="relative mt-10 space-y-3">
            {FEATURES.map(({ icon: Icon, key }) => (
              <li key={key} className="flex items-center gap-3 text-sm font-bold">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/15 text-[#ADE8F4] ring-1 ring-white/20">
                  <Icon size={17} />
                </span>
                {t(lang, key)}
              </li>
            ))}
          </ul>
        </aside>

        {/* Form đăng nhập */}
        <section className="p-6 sm:p-10">
          <div className="flex flex-col items-start">
            <h2 className="text-2xl font-black tracking-tight text-foreground">{t(lang, "auth.loginTitle")}</h2>
            <p className="mt-2 text-sm font-medium leading-6 text-muted">{t(lang, "auth.loginSub")}</p>
            {message && <p role="alert" className="mt-4 w-full rounded-xl bg-[#fef2f2] p-3 text-left text-sm text-[#c10007] dark:bg-[rgba(251,44,54,.1)] dark:text-[#ff6467]">{message}</p>}
            <button
              type="button"
              onClick={() => void loginWithGoogle()}
              disabled={googleBusy || busy}
              className="mt-6 inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-border-strong bg-white px-4 text-sm font-bold text-[#1f1f1f] shadow-sm transition hover:bg-[#f8fafc] active:scale-[0.99] disabled:opacity-60 dark:border-white/15 dark:bg-white dark:hover:bg-white/90"
            >
              <GoogleIcon size={20} />
              {googleBusy ? t(lang, "auth.loggingIn") : t(lang, "auth.googleButton")}
            </button>
            <div className="mt-6 flex w-full items-center gap-3 text-xs font-bold text-muted" aria-hidden="true">
              <span className="h-px flex-1 bg-border-strong" />
              <span>{t(lang, "auth.orEmail")}</span>
              <span className="h-px flex-1 bg-border-strong" />
            </div>
            <form onSubmit={submit} className="mt-6 w-full space-y-4 text-left">
              <label className="block text-sm font-semibold">Email
                <div className="mt-2 flex h-12 items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 focus-within:border-[var(--border-focus)] focus-within:shadow-[0_0_0_3px_var(--ring-focus)]">
                  <Mail size={17} className="shrink-0 text-[var(--muted)]" />
                  <input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[var(--muted)]" placeholder="you@example.com" />
                </div>
              </label>
              <label className="block text-sm font-semibold">{t(lang, "auth.password")}
                <input required type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} className="neo-field mt-2 h-12" placeholder={t(lang, "auth.passwordPlaceholder")} />
              </label>
              <button disabled={busy || googleBusy} className="inline-flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[linear-gradient(120deg,#023E8A,#0077B6_60%,#00B4D8)] px-4 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(2,62,138,.6)] outline-none transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50">
                {busy ? t(lang, "auth.loggingIn") : <>{t(lang, "topbar.login")} <ArrowRight size={17} /></>}
              </button>
            </form>
            <div className="mt-6 w-full border-t border-border-strong pt-5 text-center">
              <p className="text-sm text-muted">{t(lang, "auth.noAccount")}</p>
              <Link href="/register" onClick={(event) => { const next = new URLSearchParams(window.location.search).get("next"); if (next) event.currentTarget.href = `/register?next=${encodeURIComponent(next)}`; }} className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-[var(--button-hover)]">{t(lang, "auth.createAccount")}</Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
