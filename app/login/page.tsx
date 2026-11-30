"use client";

import { FormEvent, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { t, useLang } from "../components/language";

export default function LoginPage() {
  const lang = useLang();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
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

  return (
    <main className="grid min-h-[85vh] place-items-center px-4 py-10">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-border-strong bg-surface shadow-[0_20px_25px_-5px_rgba(0,0,0,.1),0_8px_10px_-6px_rgba(0,0,0,.1)] dark:shadow-[0_20px_25px_-5px_rgba(0,0,0,.5),0_8px_10px_-6px_rgba(0,0,0,.5)]">
        <div className="p-6">
          <div className="flex flex-col items-center text-center">
            <Image src="/logo.png" alt="GumballZ Hub" width={48} height={48} priority className="size-12 select-none" />
            <h1 className="mt-4 text-lg font-semibold text-foreground">{t(lang, "auth.loginTitle")}</h1>
            <p className="mt-1 text-sm text-muted [text-wrap:pretty]">{t(lang, "auth.loginSub")}</p>
            {message && <p role="alert" className="mt-4 w-full rounded-xl bg-[#fef2f2] p-3 text-left text-sm text-[#c10007] dark:bg-[rgba(251,44,54,.1)] dark:text-[#ff6467]">{message}</p>}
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
              <button disabled={busy} className="inline-flex h-12 w-full shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-[background-color,color,transform] duration-150 hover:bg-primary-hover active:scale-[0.98] motion-reduce:transform-none disabled:pointer-events-none disabled:opacity-50">
                {busy ? t(lang, "auth.loggingIn") : <>{t(lang, "topbar.login")} <ArrowRight size={17} /></>}
              </button>
            </form>
            <div className="mt-6 w-full border-t border-border-strong pt-5 text-center">
              <p className="text-sm text-muted">{t(lang, "auth.noAccount")}</p>
              <Link href="/register" onClick={(event) => { const next = new URLSearchParams(window.location.search).get("next"); if (next) event.currentTarget.href = `/register?next=${encodeURIComponent(next)}`; }} className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-border-strong bg-surface px-4 text-sm font-medium text-foreground outline-none transition-colors hover:bg-[var(--button-hover)]">{t(lang, "auth.createAccount")}</Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
