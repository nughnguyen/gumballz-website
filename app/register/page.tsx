"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Mail, UserPlus } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { GoogleIcon } from "../components/GoogleIcon";
import { t, useLang } from "../components/language";

function safeDestination(next: string | null) {
  if (!next) return "/account";
  const target = new URL(next, window.location.origin);
  return target.origin === window.location.origin ? `${target.pathname}${target.search}${target.hash}` : "/account";
}

export default function RegisterPage() {
  const lang = useLang();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);

  async function loginWithGoogle() {
    setGoogleBusy(true); setMessage("");
    const next = new URLSearchParams(window.location.search).get("next");
    const callback = new URL("/auth/callback", window.location.origin);
    if (next) callback.searchParams.set("next", safeDestination(next));
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback.toString() } });
    if (error) { setGoogleBusy(false); setMessage(t(lang, "auth.googleFailed")); }
  }

  async function submit(event: FormEvent) {
    event.preventDefault(); setMessage(""); setSuccess(false);
    if (password.length < 8) { setMessage(t(lang, "auth.passwordTooShort")); return; }
    if (password !== confirmPassword) { setMessage(t(lang, "auth.passwordMismatch")); return; }
    setBusy(true);
    const next = new URLSearchParams(window.location.search).get("next");
    const callback = new URL("/login", window.location.origin);
    if (next) callback.searchParams.set("next", safeDestination(next));
    const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: callback.toString() } });
    setBusy(false);
    if (error) { setMessage(error.message); return; }
    if (data.session) { window.location.assign(safeDestination(next)); return; }
    setSuccess(true);
    setMessage(t(lang, "auth.accountCreated"));
  }

  return <main className="grid min-h-[85vh] place-items-center bg-[var(--background)] px-5 py-28 text-[var(--foreground)]"><div className="grid w-full max-w-5xl overflow-hidden border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)] md:grid-cols-[.9fr_1.1fr]">
    <aside className="flex flex-col justify-between border-b-[3px] border-[var(--border-strong)] bg-[var(--primary)] p-7 sm:p-10 md:border-b-0 md:border-r-[3px]"><Link href="/" className="text-lg font-black">GUMBALLZ HUB</Link><div className="py-8"><span className="grid size-14 place-items-center border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)]"><UserPlus size={24}/></span><p className="mt-7 text-xs font-black tracking-[.2em]">{t(lang, "auth.startHere")}</p><h1 className="mt-3 text-4xl font-black uppercase leading-[.98] tracking-[-.05em] sm:text-5xl">{t(lang, "auth.registerTitleA")}<br/>{t(lang, "auth.registerTitleB")}</h1><p className="mt-4 max-w-sm text-sm font-semibold leading-6">{t(lang, "auth.registerAside")}</p></div><Link href="/store" className="inline-flex w-fit items-center gap-2 text-sm font-black underline decoration-2 underline-offset-4">{t(lang, "auth.viewStore")} <ArrowRight size={16}/></Link></aside>
    <section className="p-6 sm:p-10"><p className="text-xs font-black tracking-widest">{t(lang, "auth.memberBadge")}</p><h2 className="mt-2 text-2xl font-black sm:text-3xl">{t(lang, "auth.registerHeading")}</h2><p className="mt-2 text-sm font-medium leading-6 text-[var(--muted)]">{t(lang, "auth.registerSub")}</p>
      <button type="button" onClick={() => void loginWithGoogle()} disabled={googleBusy || busy} className="mt-6 inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-border-strong bg-white px-4 text-sm font-bold text-[#1f1f1f] shadow-sm transition hover:bg-[#f8fafc] active:scale-[0.99] disabled:opacity-60 dark:border-white/15 dark:bg-white dark:hover:bg-white/90"><GoogleIcon size={20} />{googleBusy ? t(lang, "auth.loggingIn") : t(lang, "auth.googleButton")}</button>
      <div className="mt-6 flex w-full items-center gap-3 text-xs font-bold text-muted" aria-hidden="true"><span className="h-px flex-1 bg-border-strong" /><span>{t(lang, "auth.orEmailRegister")}</span><span className="h-px flex-1 bg-border-strong" /></div>
      <form onSubmit={submit} className="mt-7 space-y-4"><label className="block text-sm font-extrabold">Email<div className="mt-2 flex h-12 items-center gap-3 border border-[var(--border-strong)] bg-[var(--background)] px-3 focus-within:bg-[var(--background)]"><Mail size={17}/><input required type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} className="min-w-0 flex-1 bg-transparent outline-none" placeholder="you@example.com"/></div></label>
        <label className="block text-sm font-extrabold">{t(lang, "auth.password")}<input required minLength={8} type="password" autoComplete="new-password" value={password} onChange={event=>setPassword(event.target.value)} className="neo-field mt-2" placeholder={t(lang, "auth.passwordMinPlaceholder")}/></label>
        <label className="block text-sm font-extrabold">{t(lang, "auth.confirmPassword")}<input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={event=>setConfirmPassword(event.target.value)} className="neo-field mt-2" placeholder={t(lang, "auth.confirmPasswordPlaceholder")}/></label>
        {message&&<p role={success?"status":"alert"} className={`flex items-start gap-2 border border-[var(--border-strong)] p-3 text-sm font-bold ${success?"bg-[#d5ffdf]":"bg-[#ffdbdf]"}`}>{success&&<CheckCircle2 size={17} className="shrink-0"/>}{message}</p>}
        <button disabled={busy} className="neo-button w-full">{busy ? t(lang, "auth.creatingAccount") : t(lang, "auth.createAccountButton")}<ArrowRight size={17}/></button>
      </form>
      <div className="mt-6 border-t-2 border-dashed border-[var(--border-strong)] pt-5 text-center"><p className="text-sm font-semibold text-[var(--muted)]">{t(lang, "auth.hasAccount")}</p><Link href="/login" onClick={(event)=>{const next=new URLSearchParams(window.location.search).get("next");if(next)event.currentTarget.href=`/login?next=${encodeURIComponent(next)}`}} className="neo-button-secondary mt-3 w-full">{t(lang, "topbar.login")}</Link></div>
    </section>
  </div></main>;
}
