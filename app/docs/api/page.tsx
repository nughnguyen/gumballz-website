"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Check, Copy, KeyRound, Play, Search, Send } from "lucide-react";
import { T, t, tf, useLang } from "@/app/components/language";

type Endpoint = {
  id: string;
  title: string;
  method: string;
  url: string;
  platform: string;
  category: string;
  description: string;
  baseUrl: string;
  headers?: Record<string, string> | null;
  responseSample?: unknown;
};

const PLATFORM_NAMES: Record<string, string> = {
  muse: "Muse from Meta API",
  shopee: "Shopee API",
  lazada: "Lazada API",
  taobao: "Taobao API",
  "tiktok-app": "TikTok App API",
  "shopee-affiliate": "Shopee Affiliate API",
  tiktok: "TikTok API",
  chatgpt: "ChatGPT API",
  gemini: "Gemini API",
};

const LANGS = ["curl", "python", "js", "node", "php"] as const;
type Lang = (typeof LANGS)[number];

function sampleCode(ep: Endpoint, baseUrl: string, lang: Lang): string {
  const full = `${baseUrl}${ep.url}`;
  const isPost = ep.method === "POST";
  const body = isPost ? `{\n  "api_key": "YOUR_API_KEY"\n}` : "";
  switch (lang) {
    case "curl":
      return `curl -X ${ep.method} "${full}" \\\n  -H "X-API-Key: YOUR_API_KEY"${isPost ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${body}'` : ""}`;
    case "python":
      return `import requests\n\nurl = "${full}"\nheaders = {"X-API-Key": "YOUR_API_KEY"}${isPost ? `\ndata = ${body}` : ""}\n\nresponse = requests.${ep.method.toLowerCase()}(url, headers=headers${isPost ? ", json=data" : ""})\nprint(response.json())`;
    case "js":
      return `const response = await fetch("${full}", {\n  method: "${ep.method}",\n  headers: { "X-API-Key": "YOUR_API_KEY"${isPost ? `,\n    "Content-Type": "application/json"` : ""} }${isPost ? `,\n  body: JSON.stringify(${body})` : ""},\n});\n\nconst data = await response.json();\nconsole.log(data);`;
    case "node":
      return `const response = await fetch("${full}", {\n  method: "${ep.method}",\n  headers: { "X-API-Key": "YOUR_API_KEY"${isPost ? `,\n    "Content-Type": "application/json"` : ""} }${isPost ? `,\n  body: JSON.stringify(${body})` : ""},\n});\n\nconst data = await response.json();\nconsole.log(data);`;
    case "php":
      return `<?php\n$ch = curl_init("${full}");\ncurl_setopt($ch, CURLOPT_RETURNTRANSFER, true);\ncurl_setopt($ch, CURLOPT_CUSTOMREQUEST, "${ep.method}");\ncurl_setopt($ch, CURLOPT_HTTPHEADER, [\n  "X-API-Key: YOUR_API_KEY"${isPost ? `,\n  "Content-Type: application/json"` : ""}\n]);${isPost ? `\ncurl_setopt($ch, CURLOPT_POSTFIELDS, '${body}');` : ""}\n$response = curl_exec($ch);\ncurl_close($ch);\necho $response;`;
  }
}

function methodClass(method: string) {
  return method === "POST" ? "bg-[var(--primary-light)] text-[var(--primary)]" : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
}

function DocsContent() {
  const uiLang = useLang();
  const [endpoints, setEndpoints] = useState<Endpoint[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [q, setQ] = useState("");
  const [platform, setPlatform] = useState("all");
  const [category, setCategory] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [lang, setLang] = useState<Lang>("curl");
  const [copied, setCopied] = useState(false);
  const [baseUrl, setBaseUrl] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [body, setBody] = useState("{}");
  const [trying, setTrying] = useState(false);
  const [tryResult, setTryResult] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/data/chocode-endpoints.json", { cache: "force-cache" })
      .then((r) => r.json())
      .then((all: Endpoint[]) => {
        if (!alive) return;
        setEndpoints(all);
        setLoaded(true);
        const params = new URLSearchParams(window.location.search);
        const wanted = params.get("endpoint");
        // Sidebar "Tài liệu" link tới /docs/api?platform=<platform> — lọc theo nền tảng đó.
        const platformParam = params.get("platform");
        const platformOk = platformParam && Object.prototype.hasOwnProperty.call(PLATFORM_NAMES, platformParam) ? platformParam : null;
        if (platformOk) setPlatform(platformOk);
        const pool = platformOk ? all.filter((e) => e.platform === platformOk) : all;
        const first = wanted && pool.some((e) => e.id === wanted) ? wanted : pool[0]?.id;
        if (first) {
          setSelectedId(first);
          const ep = all.find((e) => e.id === first);
          if (ep) setBaseUrl(ep.baseUrl);
        }
      })
      .catch(() => setLoaded(true));
    return () => { alive = false; };
  }, []);

  const platforms = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of endpoints) counts[e.platform] = (counts[e.platform] || 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [endpoints]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const e of endpoints) if (e.category) set.add(e.category);
    return [...set].sort();
  }, [endpoints]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return endpoints.filter((e) => {
      if (platform !== "all" && e.platform !== platform) return false;
      if (category !== "all" && e.category !== category) return false;
      if (!query) return true;
      return `${e.title} ${e.url} ${e.description}`.toLowerCase().includes(query);
    });
  }, [endpoints, q, platform, category]);

  const selected = endpoints.find((e) => e.id === selectedId) || null;
  const shown = filtered.slice(0, 500);
  const code = selected ? sampleCode(selected, baseUrl || selected.baseUrl, lang) : "";

  function select(ep: Endpoint) {
    setSelectedId(ep.id);
    setBaseUrl(ep.baseUrl);
    setTryResult(null);
    setCopied(false);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch { setCopied(false); }
  }

  async function tryIt() {
    if (!selected) return;
    setTrying(true);
    setTryResult(null);
    try {
      const full = `${baseUrl || selected.baseUrl}${selected.url}`;
      let parsedBody: unknown = undefined;
      if (selected.method === "POST") {
        try { parsedBody = JSON.parse(body || "{}"); } catch { setTryResult(t(uiLang, "docpage.apiBadJson")); setTrying(false); return; }
      }
      const res = await fetch(full, {
        method: selected.method,
        headers: { "X-API-Key": apiKey || "YOUR_API_KEY", "Content-Type": "application/json" },
        body: parsedBody !== undefined ? JSON.stringify(parsedBody) : undefined,
      });
      const text = await res.text();
      setTryResult(`HTTP ${res.status} ${res.statusText}\n${text.slice(0, 4000)}`);
    } catch (err) {
      setTryResult(tf(uiLang, "docpage.apiCallFailed", { msg: err instanceof Error ? err.message : t(uiLang, "docpage.apiNetworkError") }));
    } finally {
      setTrying(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/docs" className="inline-flex items-center gap-2 text-sm font-black underline underline-offset-4">{t(uiLang, "docpage.apiBack")}</Link>
          <h1 className="mt-4 text-3xl font-black text-[var(--foreground)] sm:text-4xl">{t(uiLang, "docpage.apiTitle")}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">{t(uiLang, "docpage.apiIntro")}</p>
          <p className="mt-2 text-sm font-semibold text-[var(--muted)]">{t(uiLang, "docpage.apiProductDocs")}{" "}<Link href="/docs/mc" className="font-bold text-[var(--primary)] underline">Minecraft</Link> · <Link href="/docs/roblox" className="font-bold text-[var(--primary)] underline">Roblox</Link></p>
        </div>
        <Link href="/profile" className="chocode-btn shrink-0 text-sm"><KeyRound size={16} /> {t(uiLang, "docpage.apiGetKey")}</Link>
      </header>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[480px_minmax(0,1fr)]">
        <section aria-label={t(uiLang, "docpage.apiListLabel")} className="space-y-3 lg:sticky lg:top-24">
          <label className="relative block w-full">
            <span className="sr-only">{t(uiLang, "docpage.apiSearchLabel")}</span>
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} type="search" placeholder={t(uiLang, "docpage.apiSearchPlaceholder")} className="chocode-field !w-full !pl-9" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} aria-label={t(uiLang, "docpage.apiPlatformLabel")} className="chocode-field !w-full">
              <option value="all">{tf(uiLang, "docpage.apiAllPlatforms", { n: endpoints.length.toLocaleString("vi-VN") })}</option>
              {platforms.map(([key, count]) => (
                <option key={key} value={key}>{PLATFORM_NAMES[key] || key} ({count})</option>
              ))}
            </select>
            <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label={t(uiLang, "docpage.apiCategoryLabel")} className="chocode-field !w-full">
              <option value="all">{t(uiLang, "docpage.apiAllCategories")}</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="max-h-[62vh] overflow-y-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)]">
            {!loaded ? (
              <p className="animate-pulse p-4 text-sm font-semibold text-[var(--muted)]">{t(uiLang, "docpage.apiLoadingList")}</p>
            ) : shown.length === 0 ? (
              <p className="p-4 text-sm font-semibold text-[var(--muted)]">{t(uiLang, "docpage.apiNoResults")}</p>
            ) : (
              <ol className="divide-y divide-[var(--border-strong)]">
                {shown.map((e, i) => (
                  <li key={e.id}>
                    <button type="button" onClick={() => select(e)} aria-current={selectedId === e.id ? "true" : undefined} className={`flex w-full items-start gap-3 px-3 py-2.5 text-left ${selectedId === e.id ? "bg-[var(--primary-light)]" : "hover:bg-[var(--background)]"}`}>
                      <span className="w-8 shrink-0 pt-0.5 text-right text-xs font-black tabular-nums text-[var(--muted)]">{i + 1}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className={`rounded px-1.5 py-0.5 text-[11px] font-black ${methodClass(e.method)}`}>{e.method}</span>
                          <span className="min-w-0 flex-1 truncate text-sm font-bold text-[var(--foreground)]">{e.title}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-[var(--muted)]">{e.url}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>
          {filtered.length > shown.length && <p className="text-xs font-semibold text-[var(--muted)]">{tf(uiLang, "docpage.apiShowing", { shown: shown.length, filtered: filtered.length })}</p>}
        </section>

        <section aria-label={t(uiLang, "docpage.apiDetailLabel")} className="min-w-0 space-y-4">
          {!selected ? (
            <div className="chocode-card p-10 text-center text-sm font-semibold text-[var(--muted)]">{loaded ? t(uiLang, "docpage.apiSelectPrompt") : t(uiLang, "docpage.apiLoading")}</div>
          ) : (
            <>
              <div className="chocode-card p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded px-2 py-1 text-xs font-black ${methodClass(selected.method)}`}>{selected.method}</span>
                  <h2 className="text-xl font-black text-[var(--foreground)]">{selected.title}</h2>
                </div>
                <code className="mt-3 block break-all rounded-lg bg-[var(--secondary)] px-3 py-2 font-mono text-sm font-bold">{selected.url}</code>
                <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{selected.description || t(uiLang, "docpage.apiNoDesc")}</p>
                <p className="mt-3"><span className="rounded-full bg-[var(--primary-light)] px-2.5 py-1 text-[11px] font-black text-[var(--primary)]">{selected.category}</span> <span className="rounded-full bg-[var(--secondary)] px-2.5 py-1 text-[11px] font-black text-[var(--muted)]">{PLATFORM_NAMES[selected.platform] || selected.platform}</span></p>
                <div className="mt-4">
                  <label htmlFor="docs-base-url" className="text-xs font-black uppercase tracking-wide text-[var(--muted)]">{t(uiLang, "docpage.apiBaseUrl")}</label>
                  <input id="docs-base-url" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} className="chocode-field mt-1.5 !w-full font-mono !text-sm" />
                  <p className="mt-2 break-all font-mono text-xs text-[var(--muted)]">{baseUrl}{selected.url}</p>
                </div>
              </div>

              <div className="chocode-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-strong)] p-4">
                  <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-[var(--foreground)]"><BookOpen size={16} /> {t(uiLang, "docpage.apiSampleCode")}</h3>
                  <div className="flex flex-wrap gap-1" role="tablist" aria-label={t(uiLang, "docpage.apiSampleLangLabel")}>
                    {LANGS.map((l) => (
                      <button key={l} type="button" role="tab" aria-selected={lang === l} onClick={() => setLang(l)} className={`rounded-lg px-2.5 py-1.5 text-xs font-black ${lang === l ? "bg-[var(--primary)] text-white" : "bg-[var(--secondary)] text-[var(--foreground)] hover:bg-[var(--background)]"}`}>{l}</button>
                    ))}
                    <button type="button" onClick={copy} className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1.5 text-xs font-black hover:bg-[var(--background)]">{copied ? <Check size={13} /> : <Copy size={13} />} {copied ? t(uiLang, "docpage.apiCopied") : t(uiLang, "docpage.apiCopy")}</button>
                  </div>
                </div>
                <pre className="overflow-x-auto bg-[#081826] p-4 font-mono text-[13px] leading-6 text-emerald-100"><code>{code}</code></pre>
              </div>

              <div className="chocode-card p-5 sm:p-6">
                <h3 className="flex items-center gap-2 text-sm font-black uppercase tracking-wide text-[var(--foreground)]"><Play size={16} /> {t(uiLang, "docpage.apiTryTitle")}</h3>
                <div className="mt-4 space-y-3">
                  <label className="block">
                    <span className="text-xs font-black uppercase tracking-wide text-[var(--muted)]">Headers — X-API-Key</span>
                    <input value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder={t(uiLang, "docpage.apiApiKeyPlaceholder")} className="chocode-field mt-1.5 !w-full font-mono !text-sm" />
                  </label>
                  {selected.method === "POST" && (
                    <label className="block">
                      <span className="text-xs font-black uppercase tracking-wide text-[var(--muted)]">Request body (JSON)</span>
                      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} spellCheck={false} className="chocode-field mt-1.5 !w-full font-mono !text-sm" />
                    </label>
                  )}
                  <button type="button" onClick={tryIt} disabled={trying} className="chocode-btn text-sm disabled:opacity-50"><Send size={16} /> {trying ? t(uiLang, "docpage.apiSending") : t(uiLang, "docpage.apiSend")}</button>
                  {tryResult && <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-xl bg-[#081826] p-4 font-mono text-xs leading-5 text-emerald-100">{tryResult}</pre>}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export default function DocsPage() {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6"><div className="chocode-card animate-pulse p-10"><T k="docpage.apiLoadingFallback" /></div></main>}>
      <DocsContent />
    </Suspense>
  );
}
