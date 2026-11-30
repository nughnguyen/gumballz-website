"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, KeyRound, Mail, Save, ShieldCheck } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { useToast } from "../components/Toast";
import { useSession } from "../components/useSession";
import { t, tf, useLang } from "../components/language";

type Purchase = { id: string; status: string; amount?: number };

function money(v: number) {
  return `${v.toLocaleString("vi-VN")}₫`;
}

function loadDraft() {
  try {
    return JSON.parse(window.localStorage.getItem("gz-profile-draft") ?? "{}") as Record<string, string>;
  } catch {
    return {} as Record<string, string>;
  }
}

export default function ProfilePage() {
  const lang = useLang();
  const { toast } = useToast();
  const { isAdmin } = useSession();
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState("");
  const [memberSince, setMemberSince] = useState("");
  const [totalOrders, setTotalOrders] = useState(0);
  const [completedOrders, setCompletedOrders] = useState(0);
  const [balance, setBalance] = useState(0);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [zalo, setZalo] = useState("");
  const [telegram, setTelegram] = useState("");
  const [saving, setSaving] = useState(false);

  const [telegramChatId, setTelegramChatId] = useState("");
  const [emailNotif, setEmailNotif] = useState({ orders: true, messages: true, system: true });
  const [telegramNotif, setTelegramNotif] = useState({ orders: false, messages: false, system: false });
  const [notifSaving, setNotifSaving] = useState(false);

  useEffect(() => {
    const draft = loadDraft();
    setFullName(draft.fullName ?? "");
    setPhone(draft.phone ?? "");
    setZalo(draft.zalo ?? "");
    setTelegram(draft.telegram ?? "");
    try {
      setTelegramChatId(window.localStorage.getItem("gz-telegram-chat-id") ?? "");
      const saved = JSON.parse(window.localStorage.getItem("gz-email-notif") ?? "null") as typeof emailNotif | null;
      if (saved && typeof saved.orders === "boolean") setEmailNotif({ orders: saved.orders, messages: saved.messages ?? true, system: saved.system ?? true });
    } catch { /* bỏ qua */ }
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) { location.assign("/login?next=/profile"); return; }
      if (active) {
        setEmail(data.user.email || "");
        setMemberSince(new Date(data.user.created_at).toLocaleDateString("vi-VN"));
        if (!draft.fullName) setFullName((data.user.email || "GumballZ").split("@")[0]);
      }
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) { location.assign("/login?next=/profile"); return; }
      const headers = { Authorization: `Bearer ${token}` };
      const [purchasesResponse, walletResponse] = await Promise.all([
        fetch("/api/account/purchases", { headers, cache: "no-store" }),
        fetch("/api/wallet", { headers, cache: "no-store" }),
      ]);
      const [purchaseData, walletData] = await Promise.all([purchasesResponse.json(), walletResponse.json()]);
      if (active) {
        if (purchaseData.success) {
          const list = (purchaseData.data || []) as Purchase[];
          setTotalOrders(list.length);
          setCompletedOrders(list.filter((p) => p.status === "completed").length);
        }
        if (walletData.success) setBalance(Number(walletData.balance) || 0);
        setReady(true);
      }
    })();
    return () => { active = false; };
  }, []);

  function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      toast(t(lang, "profile.missingNameTitle"), { kind: "error", message: t(lang, "profile.missingNameBody") });
      return;
    }
    try {
      window.localStorage.setItem("gz-profile-draft", JSON.stringify({ fullName, phone, zalo, telegram }));
    } catch { /* bỏ qua */ }
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      toast(t(lang, "profile.savedLocalTitle"), { kind: "info", message: t(lang, "profile.savedLocalBody") });
    }, 400);
  }

  function saveTelegramChatId(value: string) {
    setTelegramChatId(value);
    try { window.localStorage.setItem("gz-telegram-chat-id", value); } catch { /* bỏ qua */ }
  }

  function toggleEmailNotif(key: keyof typeof emailNotif) {
    setEmailNotif((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try { window.localStorage.setItem("gz-email-notif", JSON.stringify(next)); } catch { /* bỏ qua */ }
      return next;
    });
  }

  // Chưa có API lưu cấu hình thông báo lên máy chủ: chỉ lưu trên thiết bị này.
  function saveNotifSettings() {
    try {
      window.localStorage.setItem("gz-email-notif", JSON.stringify(emailNotif));
      window.localStorage.setItem("gz-telegram-chat-id", telegramChatId);
    } catch { /* bỏ qua */ }
    setNotifSaving(true);
    window.setTimeout(() => {
      setNotifSaving(false);
      toast(t(lang, "profile.savedLocalTitle"), { kind: "info", message: t(lang, "profile.savedNotifBody") });
    }, 400);
  }

  if (!ready) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className="chocode-card animate-pulse p-10 text-center text-sm text-[var(--muted)]">{t(lang, "profile.loading")}</div>
      </main>
    );
  }

  const name = fullName.trim() || email.split("@")[0] || "GumballZ";
  const initial = (name.charAt(0) || "G").toUpperCase();

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[var(--muted)]">
        <Link href="/" className="font-bold hover:text-[var(--primary)] hover:underline">{t(lang, "nav.home")}</Link>
        <span className="mx-2" aria-hidden="true">&gt;</span>
        <span aria-current="page" className="font-bold text-[var(--foreground)]">{t(lang, "menu.profile")}</span>
      </nav>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <section aria-label={t(lang, "profile.yourProfileLabel")} className="chocode-card p-6 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <span className="grid size-[90px] shrink-0 place-items-center rounded-full bg-[var(--primary)] text-3xl font-black text-white shadow-[var(--elevation-card)]">
                {initial}
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="truncate text-2xl font-black text-[var(--foreground)]">{name}</h1>
                <p className="mt-2">
                  <span className="inline-flex items-center rounded-full bg-[var(--primary-light)]/60 px-3 py-1 text-xs font-black text-[var(--primary)]">{t(lang, "profile.memberBadge")}</span>
                </p>
                <p className="mt-2 flex items-center gap-1.5 truncate text-sm text-[var(--muted)]">
                  <Mail size={14} className="shrink-0" /> {email}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">{tf(lang, "profile.memberSince", { date: memberSince || "—" })}</p>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-3 divide-x divide-[var(--border-strong)] rounded-2xl border border-[var(--border-strong)] bg-[var(--background)] text-center">
              <div className="px-2 py-4">
                <dt className="text-xs text-[var(--muted)]">{t(lang, "profile.totalOrders")}</dt>
                <dd className="mt-1 text-xl font-black text-[var(--foreground)]">{totalOrders}</dd>
              </div>
              <div className="px-2 py-4">
                <dt className="text-xs text-[var(--muted)]">{t(lang, "profile.completedOrders")}</dt>
                <dd className="mt-1 text-xl font-black text-[var(--foreground)]">{completedOrders}</dd>
              </div>
              <div className="px-2 py-4">
                <dt className="text-xs text-[var(--muted)]">{t(lang, "profile.walletBalance")}</dt>
                <dd className="mt-1 truncate text-xl font-black text-[var(--primary)]">{money(balance)}</dd>
              </div>
            </dl>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link href="/account" className="inline-flex items-center gap-1 text-sm font-bold text-[var(--primary)] hover:underline">
                {t(lang, "profile.topUp")}
              </Link>
              {isAdmin && <Link href="/admin" className="neo-button"><ShieldCheck size={17} /> {t(lang, "wallet.openAdmin")} <ArrowUpRight size={16} /></Link>}
            </div>
          </section>

          <section aria-label={t(lang, "profile.infoLabel")} className="chocode-card p-6 sm:p-7">
            <h2 className="text-lg font-black text-[var(--foreground)]">{t(lang, "profile.infoTitle")}</h2>
            <form onSubmit={saveProfile} className="mt-5 space-y-5">
              <div>
                <label htmlFor="profile-name" className="block text-sm font-black text-[var(--foreground)]">
                  {t(lang, "profile.fullName")} <span className="text-red-600">*</span>
                </label>
                <input
                  id="profile-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  type="text"
                  placeholder={t(lang, "profile.fullNamePlaceholder")}
                  className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                />
              </div>
              <div>
                <label htmlFor="profile-phone" className="block text-sm font-black text-[var(--foreground)]">{t(lang, "profile.phone")}</label>
                <input
                  id="profile-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  type="tel"
                  placeholder={t(lang, "profile.phonePlaceholder")}
                  className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                />
              </div>
              <div>
                <label htmlFor="profile-zalo" className="block text-sm font-black text-[var(--foreground)]">{t(lang, "profile.zalo")}</label>
                <input
                  id="profile-zalo"
                  value={zalo}
                  onChange={(e) => setZalo(e.target.value)}
                  type="text"
                  placeholder={t(lang, "profile.zaloPlaceholder")}
                  className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                />
              </div>
              <div>
                <label htmlFor="profile-telegram" className="block text-sm font-black text-[var(--foreground)]">Telegram Username</label>
                <input
                  id="profile-telegram"
                  value={telegram}
                  onChange={(e) => setTelegram(e.target.value)}
                  type="text"
                  placeholder={t(lang, "profile.telegramPlaceholder")}
                  className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                />
              </div>
              <button type="submit" disabled={saving} className="neo-button h-12 px-6 disabled:opacity-60">
                <Save size={17} /> {saving ? t(lang, "profile.saving") : t(lang, "profile.saveChanges")}
              </button>
            </form>
          </section>
        </div>

        <div className="min-w-0 space-y-5">
          <section aria-label={t(lang, "profile.notifLabel")} className="chocode-card p-6">
            <h2 className="flex items-center gap-2 text-base font-black text-[var(--foreground)]">
              <Bell size={18} className="text-[var(--primary)]" /> {t(lang, "profile.notifLabel")}
            </h2>
            <label htmlFor="profile-tg-chat-id" className="mt-5 block text-sm font-black text-[var(--foreground)]">{t(lang, "profile.tgChatId")}</label>
            <input
              id="profile-tg-chat-id"
              value={telegramChatId}
              onChange={(e) => saveTelegramChatId(e.target.value)}
              type="text"
              placeholder={t(lang, "profile.tgChatIdPlaceholder")}
              className="mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
            />
            <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
              {t(lang, "profile.tgChatIdHelp")}
            </p>
            <p className="mt-5 text-sm font-black text-[var(--foreground)]">{t(lang, "profile.viaEmail")}</p>
            <div className="mt-2 space-y-2.5">
              {([
                { key: "orders", labelKey: "profile.notifOrders" },
                { key: "messages", labelKey: "profile.notifMessages" },
                { key: "system", labelKey: "profile.notifSystem" },
              ] as const).map((item) => (
                <label key={item.key} className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--foreground)]">
                  <input type="checkbox" checked={emailNotif[item.key]} onChange={() => toggleEmailNotif(item.key)} className="size-4 accent-[var(--primary)]" />
                  {t(lang, item.labelKey)}
                </label>
              ))}
            </div>
            <p className="mt-5 text-sm font-black text-[var(--foreground)]">{t(lang, "profile.viaTelegram")}</p>
            <div className="mt-2 space-y-2.5">
              {([
                { key: "orders", labelKey: "profile.notifOrders" },
                { key: "messages", labelKey: "profile.notifMessages" },
                { key: "system", labelKey: "profile.notifSystem" },
              ] as const).map((item) => (
                <label key={item.key} className="flex cursor-not-allowed items-center gap-2.5 text-sm text-[var(--muted)]" title={t(lang, "profile.tgNotifUnavailable")}>
                  <input type="checkbox" checked={telegramNotif[item.key]} disabled className="size-4 accent-[var(--primary)]" />
                  {t(lang, item.labelKey)} {t(lang, "profile.comingSoon")}
                </label>
              ))}
            </div>
            <button type="button" disabled={notifSaving} onClick={saveNotifSettings} className="neo-button mt-5 h-11 w-full justify-center disabled:opacity-60">
              <Save size={16} /> {notifSaving ? t(lang, "profile.saving") : t(lang, "profile.saveChanges")}
            </button>
          </section>

          <section aria-label={t(lang, "profile.apiKeyLabel")} className="chocode-card p-6">
            <h2 className="flex items-center gap-2 text-base font-black text-[var(--foreground)]">
              <KeyRound size={18} className="text-[var(--primary)]" /> {t(lang, "profile.apiKeyLabel")}
            </h2>
            <p className="mt-3 text-sm text-[var(--muted)]">{t(lang, "profile.noKey")}</p>
            <button
              type="button"
              onClick={() => toast(t(lang, "profile.apiKeySoonTitle"), { kind: "info", message: t(lang, "profile.apiKeySoonBody") })}
              className="neo-button mt-4 h-11 w-full justify-center"
            >
              <KeyRound size={16} /> {t(lang, "profile.createApiKey")}
            </button>
            <dl className="mt-5 grid grid-cols-2 gap-3 text-center">
              {[
                { labelKey: "profile.used", value: "0" },
                { labelKey: "profile.remaining", value: "0" },
                { labelKey: "profile.usedPct", value: "0%" },
                { labelKey: "profile.quota", value: "0" },
              ].map((s) => (
                <div key={s.labelKey} className="rounded-2xl border border-[var(--border-strong)] bg-[var(--background)] px-2 py-3.5">
                  <dt className="text-xs text-[var(--muted)]">{t(lang, s.labelKey)}</dt>
                  <dd className="mt-1 text-lg font-black text-[var(--foreground)]">{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </main>
  );
}
