"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Check, ClipboardPaste, Copy, KeyRound, Search, ShieldCheck } from "lucide-react";
import { useToast } from "./Toast";
import { t, tf, useLang } from "./language";

type KeyResult = { status: "active" | "inactive" | "expired"; type: string; category: string; expiresAt: string; deviceBound: boolean; maxDevices: number };

export default function KeyLookup() {
  const [key, setKey] = useState("");
  const [result, setResult] = useState<KeyResult | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const lang = useLang();

  async function pasteKey() {
    try { setKey(await navigator.clipboard.readText()); setMessage(""); }
    catch { setMessage(t(lang, "chrome.keyLookup.clipboardReadFail")); }
  }

  async function lookup(event: FormEvent) {
    event.preventDefault(); setBusy(true); setResult(null); setMessage("");
    try {
      const response = await fetch("/api/keys/status", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key }), cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || !payload.success) { setMessage(payload.error || t(lang, "chrome.keyLookup.lookupFail")); return; }
      setResult(payload.data);
    } catch { setMessage(t(lang, "chrome.keyLookup.serverFail")); }
    finally { setBusy(false); }
  }

  async function copyKey() {
    try { await navigator.clipboard.writeText(key); setCopied(true); toast(t(lang, "chrome.keyLookup.copied"), { message: t(lang, "chrome.keyLookup.copiedMsg") }); window.setTimeout(() => setCopied(false), 1500); }
    catch { setMessage(t(lang, "chrome.keyLookup.copyFail")); }
  }

  const label = result?.status === "active" ? t(lang, "chrome.keyLookup.statusActive") : result?.status === "expired" ? t(lang, "chrome.keyLookup.statusExpired") : t(lang, "chrome.keyLookup.statusInactive");
  return <section className="chocode-card p-5 sm:p-7" aria-labelledby="key-lookup-title">
    <div className="flex items-start gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary-light)] text-[var(--primary)]"><KeyRound size={21}/></span><div><p className="text-xs font-black uppercase tracking-[.16em]">KEY STATUS</p><h2 id="key-lookup-title" className="mt-1 text-2xl font-black">{t(lang, "chrome.keyLookup.title")}</h2><p className="mt-1 text-sm text-[var(--muted)]">{t(lang, "chrome.keyLookup.subtitle")}</p></div></div>
    <form onSubmit={lookup} className="mt-5"><label htmlFor="key-lookup-input" className="mb-2 block text-sm font-extrabold">{t(lang, "chrome.keyLookup.keyLabel")}</label><div className="flex flex-col gap-3 sm:flex-row"><input id="key-lookup-input" name="key" autoComplete="off" spellCheck={false} value={key} onChange={event => setKey(event.target.value)} placeholder={t(lang, "chrome.keyLookup.placeholder")} className="neo-field min-w-0 flex-1 font-mono text-sm"/><button type="button" onClick={pasteKey} className="neo-button-secondary shrink-0"><ClipboardPaste size={17}/> {t(lang, "chrome.keyLookup.paste")}</button></div>
      <button type="submit" disabled={busy || !key.trim()} className="neo-button mt-4 w-full sm:w-auto"><Search size={17}/>{busy ? t(lang, "chrome.keyLookup.checking") : t(lang, "chrome.keyLookup.check")}</button>
    </form>
    {message && <p role="status" aria-live="polite" className="mt-4 rounded-xl bg-[var(--surface)] px-4 py-3 text-sm font-bold ring-1 ring-[var(--border-strong)]">{message}</p>}
    {result && <div role="status" aria-live="polite" className="mt-5 rounded-2xl bg-[var(--surface)] p-4 ring-1 ring-[var(--border-strong)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2"><ShieldCheck className="text-[var(--success)]"/><b className="text-lg font-black">{label}</b></div><span className="neo-badge">{result.type}</span></div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3"><div><dt className="text-[var(--muted)]">{t(lang, "chrome.keyLookup.category")}</dt><dd className="font-extrabold">{result.category === "roblox" ? "Roblox" : "Mod Menu"}</dd></div><div><dt className="text-[var(--muted)]">{t(lang, "chrome.keyLookup.expires")}</dt><dd className="font-extrabold">{new Intl.DateTimeFormat(lang === "en" ? "en-US" : "vi-VN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(result.expiresAt))}</dd></div><div><dt className="text-[var(--muted)]">{t(lang, "chrome.keyLookup.devices")}</dt><dd className="font-extrabold">{tf(lang, result.deviceBound ? "chrome.keyLookup.bound" : "chrome.keyLookup.unbound", { n: result.maxDevices })}</dd></div></dl>
      <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={copyKey} className="neo-button-secondary">{copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? t(lang, "chrome.keyLookup.copiedBtn") : t(lang, "chrome.keyLookup.copyBtn")}</button><Link href={`/docs?article=key-activation`} className="neo-button-secondary">{t(lang, "chrome.keyLookup.guide")}</Link></div>
    </div>}
  </section>;
}
