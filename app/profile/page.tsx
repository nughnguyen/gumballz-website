"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, KeyRound, Lock, Mail, Save, ShieldCheck, Upload } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { useToast } from "../components/Toast";
import { useSession } from "../components/useSession";
import { t, tf, useLang } from "../components/language";

type Purchase = { id: string; status: string; amount?: number };

type NotifSet = { orders: boolean; messages: boolean; system: boolean };
type NotifPrefs = { email: NotifSet; telegram: NotifSet; discord: NotifSet };
type NotifKind = keyof NotifSet;
type NotifChannel = keyof NotifPrefs;

const DEFAULT_PREFS: NotifPrefs = {
  email: { orders: true, messages: true, system: true },
  telegram: { orders: false, messages: false, system: false },
  discord: { orders: false, messages: false, system: false },
};

const NOTIF_KINDS: { key: NotifKind; labelKey: string }[] = [
  { key: "orders", labelKey: "profile.notifOrders" },
  { key: "messages", labelKey: "profile.notifMessages" },
  { key: "system", labelKey: "profile.notifSystem" },
];

function money(v: number) {
  return `${v.toLocaleString("vi-VN")}₫`;
}

/** Đọc hồ sơ cũ chỉ lưu trên thiết bị này — chỉ dùng để seed 1 lần lên máy chủ. */
function loadLocalDraft() {
  try {
    const draft = JSON.parse(window.localStorage.getItem("gz-profile-draft") ?? "{}") as Record<string, string>;
    const telegramChatId = window.localStorage.getItem("gz-telegram-chat-id") ?? "";
    let emailNotif: NotifSet | null = null;
    try {
      const saved = JSON.parse(window.localStorage.getItem("gz-email-notif") ?? "null") as NotifSet | null;
      if (saved && typeof saved.orders === "boolean") emailNotif = { orders: saved.orders, messages: saved.messages ?? true, system: saved.system ?? true };
    } catch { /* bỏ qua */ }
    return { draft, telegramChatId, emailNotif };
  } catch {
    return { draft: {} as Record<string, string>, telegramChatId: "", emailNotif: null as NotifSet | null };
  }
}

function parsePrefs(raw: unknown, emailFallback: NotifSet | null): NotifPrefs {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return emailFallback ? { ...DEFAULT_PREFS, email: emailFallback } : DEFAULT_PREFS;
  }
  const obj = raw as Record<string, unknown>;
  const channel = (key: NotifChannel): NotifSet => {
    const c = obj[key];
    if (!c || typeof c !== "object" || Array.isArray(c)) return DEFAULT_PREFS[key];
    const o = c as Record<string, unknown>;
    return { orders: o.orders === true, messages: o.messages === true, system: o.system === true };
  };
  return {
    email: obj.email ? channel("email") : (emailFallback ?? DEFAULT_PREFS.email),
    telegram: channel("telegram"),
    discord: channel("discord"),
  };
}

const strOf = (v: unknown) => (typeof v === "string" ? v : "");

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

  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [newEmail, setNewEmail] = useState("");
  const [emailChanging, setEmailChanging] = useState(false);

  // Tài khoản đăng nhập bằng Google không có mật khẩu email: ẩn mục đổi
  // email/mật khẩu với họ (mặc định false, bật khi app_metadata có 'email').
  const [hasEmailLogin, setHasEmailLogin] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwChanging, setPwChanging] = useState(false);

  const [telegramChatId, setTelegramChatId] = useState("");
  const [discordId, setDiscordId] = useState("");
  const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>(DEFAULT_PREFS);
  const [notifSaving, setNotifSaving] = useState(false);
  const seededRef = useRef(false);

  useEffect(() => {
    let active = true;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) { location.assign("/login?next=/profile"); return; }
      const meta = (data.user.user_metadata || {}) as Record<string, unknown>;
      const appMeta = (data.user.app_metadata || {}) as Record<string, unknown>;
      const providers = Array.isArray(appMeta.providers)
        ? (appMeta.providers as string[])
        : typeof appMeta.provider === "string"
          ? [appMeta.provider]
          : [];
      if (!active) return;
      setHasEmailLogin(providers.includes("email"));
      const local = loadLocalDraft();
      const pick = (key: string, draftKey?: string) => strOf(meta[key]) || (draftKey ? strOf(local.draft[draftKey]) : "");
      const initial = {
        // Google trả tên qua full_name — dùng làm tên hiển thị khi chưa có display_name.
        fullName: pick("display_name", "fullName") || strOf(meta.full_name) || (data.user.email || "GumballZ").split("@")[0],
        phone: pick("phone", "phone"),
        zalo: pick("zalo", "zalo"),
        telegram: pick("telegram", "telegram"),
        telegramChatId: strOf(meta.telegram_chat_id) || local.telegramChatId,
        discordId: strOf(meta.discord_id),
        avatarUrl: strOf(meta.avatar_url),
        prefs: parsePrefs(meta.notif_prefs, local.emailNotif),
      };
      if (!active) return;
      setEmail(data.user.email || "");
      setMemberSince(new Date(data.user.created_at).toLocaleDateString("vi-VN"));
      setFullName(initial.fullName);
      setPhone(initial.phone);
      setZalo(initial.zalo);
      setTelegram(initial.telegram);
      setTelegramChatId(initial.telegramChatId);
      setDiscordId(initial.discordId);
      setAvatarUrl(initial.avatarUrl);
      setNotifPrefs(initial.prefs);
      // Metadata trống mà máy này còn bản nháp localStorage cũ: seed 1 lần
      // lên máy chủ (im lặng, không toast) để hồ sơ không bị mất khi đổi máy.
      const hasServerProfile = ["display_name", "phone", "zalo", "telegram", "telegram_chat_id", "discord_id", "avatar_url", "notif_prefs"].some(
        (k) => strOf(meta[k]) !== "" || (k === "notif_prefs" && meta[k] !== undefined && meta[k] !== null),
      );
      const hasLocalDraft =
        Object.values(local.draft).some((v) => typeof v === "string" && v.trim() !== "") ||
        local.telegramChatId.trim() !== "" ||
        local.emailNotif !== null;
      if (!hasServerProfile && hasLocalDraft && !seededRef.current) {
        seededRef.current = true;
        void supabase.auth.updateUser({
          data: {
            display_name: initial.fullName,
            phone: initial.phone,
            zalo: initial.zalo,
            telegram: initial.telegram,
            telegram_chat_id: initial.telegramChatId,
            notif_prefs: initial.prefs,
          },
        }).catch(() => { /* seed thất bại thì user vẫn lưu tay được */ });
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

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim()) {
      toast(t(lang, "profile.missingNameTitle"), { kind: "error", message: t(lang, "profile.missingNameBody") });
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({
      data: { display_name: fullName.trim(), phone: phone.trim(), zalo: zalo.trim(), telegram: telegram.trim() },
    });
    setSaving(false);
    if (error) {
      toast(t(lang, "profile.saveFailed"), { kind: "error", message: error.message });
      return;
    }
    toast(t(lang, "profile.savedTitle"), { kind: "info", message: t(lang, "profile.savedBody") });
  }

  async function uploadAvatar(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarError(t(lang, "profile.avatarError"));
      return;
    }
    setAvatarUploading(true);
    setAvatarError("");
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) throw new Error(t(lang, "profile.saveFailed"));
      const response = await fetch("/api/profile/avatar", {
        method: "POST",
        headers: { Authorization: `Bearer ${sessionData.session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ files: [{ type: file.type, size: file.size }] }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || t(lang, "profile.saveFailed"));
      const upload = result.uploads?.[0] as { path: string; token: string; url: string } | undefined;
      if (!upload) throw new Error(t(lang, "profile.saveFailed"));
      const { error } = await supabase.storage.from("game-account-screenshots").uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
      if (error) throw new Error(`Không tải được ảnh lên Supabase Storage: ${error.message}`);
      setAvatarUrl(upload.url);
      const { error: saveError } = await supabase.auth.updateUser({ data: { avatar_url: upload.url } });
      if (saveError) throw new Error(saveError.message);
      toast(t(lang, "profile.avatarSaved"), { kind: "info", message: t(lang, "profile.savedBody") });
    } catch (cause) {
      setAvatarError(cause instanceof Error ? cause.message : t(lang, "profile.saveFailed"));
    } finally {
      setAvatarUploading(false);
    }
  }

  async function changeEmail(e: React.FormEvent) {
    e.preventDefault();
    const next = newEmail.trim();
    if (!next) return;
    if (next.toLowerCase() === email.toLowerCase()) {
      toast(t(lang, "profile.changeEmailSame"), { kind: "error" });
      return;
    }
    setEmailChanging(true);
    const { error } = await supabase.auth.updateUser({ email: next });
    setEmailChanging(false);
    if (error) {
      toast(t(lang, "profile.saveFailed"), { kind: "error", message: error.message });
      return;
    }
    setNewEmail("");
    toast(t(lang, "profile.changeEmailSent"), { kind: "info", message: t(lang, "profile.changeEmailNote") });
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast(t(lang, "auth.passwordTooShort"), { kind: "error" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast(t(lang, "auth.passwordMismatch"), { kind: "error" });
      return;
    }
    setPwChanging(true);
    const { error: verifyError } = await supabase.auth.signInWithPassword({ email, password: currentPassword });
    if (verifyError) {
      setPwChanging(false);
      toast(t(lang, "profile.wrongCurrentPassword"), { kind: "error" });
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPwChanging(false);
    if (error) {
      toast(t(lang, "profile.saveFailed"), { kind: "error", message: error.message });
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    toast(t(lang, "profile.passwordChanged"), { kind: "info" });
  }

  function toggleNotif(channel: NotifChannel, key: NotifKind) {
    setNotifPrefs((prev) => ({ ...prev, [channel]: { ...prev[channel], [key]: !prev[channel][key] } }));
  }

  async function saveNotifSettings() {
    setNotifSaving(true);
    const { error } = await supabase.auth.updateUser({
      data: { telegram_chat_id: telegramChatId.trim(), discord_id: discordId.trim(), notif_prefs: notifPrefs },
    });
    setNotifSaving(false);
    if (error) {
      toast(t(lang, "profile.saveFailed"), { kind: "error", message: error.message });
      return;
    }
    toast(t(lang, "profile.savedTitle"), { kind: "info", message: t(lang, "profile.savedBody") });
  }

  if (!ready) {
    return (
      <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
        <div className="hub-card animate-pulse p-10 text-center text-sm text-[var(--muted)]">{t(lang, "profile.loading")}</div>
      </main>
    );
  }

  const name = fullName.trim() || email.split("@")[0] || "GumballZ";
  const initial = (name.charAt(0) || "G").toUpperCase();
  const inputCls = "mt-2 h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-4 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]";

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-[var(--muted)]">
        <Link href="/" className="font-bold hover:text-[var(--primary)] hover:underline">{t(lang, "nav.home")}</Link>
        <span className="mx-2" aria-hidden="true">&gt;</span>
        <span aria-current="page" className="font-bold text-[var(--foreground)]">{t(lang, "menu.profile")}</span>
      </nav>
      <div className="grid items-start gap-5 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-5">
          <section aria-label={t(lang, "profile.yourProfileLabel")} className="hub-card p-6 sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
              <div className="flex shrink-0 flex-col items-center gap-3">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="" className="size-[90px] rounded-full object-cover shadow-[var(--elevation-card)]" />
                ) : (
                  <span className="grid size-[90px] place-items-center rounded-full bg-[var(--primary)] text-3xl font-black text-white shadow-[var(--elevation-card)]">
                    {initial}
                  </span>
                )}
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => { void uploadAvatar(e.target.files); e.target.value = ""; }}
                />
                <button type="button" onClick={() => avatarInputRef.current?.click()} disabled={avatarUploading} className="neo-button-secondary inline-flex min-h-9 items-center gap-1.5 px-3 py-1 text-xs disabled:opacity-50">
                  <Upload size={14} /> {avatarUploading ? t(lang, "profile.avatarUploading") : t(lang, "profile.avatarUpload")}
                </button>
                {avatarError && <p role="alert" className="max-w-[180px] text-center text-xs font-bold text-danger">{avatarError}</p>}
              </div>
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

          <section aria-label={t(lang, "profile.infoLabel")} className="hub-card p-6 sm:p-7">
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
                  className={inputCls}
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
                  className={inputCls}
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
                  className={inputCls}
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
                  className={inputCls}
                />
              </div>
              <button type="submit" disabled={saving} className="neo-button h-12 px-6 disabled:opacity-60">
                <Save size={17} /> {saving ? t(lang, "profile.saving") : t(lang, "profile.saveChanges")}
              </button>
            </form>
          </section>

          {hasEmailLogin && (<section aria-label={t(lang, "profile.changeEmailTitle")} className="hub-card p-6 sm:p-7">
            <h2 className="flex items-center gap-2 text-lg font-black text-[var(--foreground)]">
              <Mail size={18} className="text-[var(--primary)]" /> {t(lang, "profile.changeEmailTitle")}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{email}</p>
            <form onSubmit={changeEmail} className="mt-4 space-y-4">
              <div>
                <label htmlFor="profile-new-email" className="block text-sm font-black text-[var(--foreground)]">{t(lang, "profile.newEmail")}</label>
                <input
                  id="profile-new-email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  type="email"
                  placeholder={t(lang, "profile.newEmailPlaceholder")}
                  className={inputCls}
                />
              </div>
              <p className="text-xs leading-5 text-[var(--muted)]">{t(lang, "profile.changeEmailNote")}</p>
              <button type="submit" disabled={emailChanging || !newEmail.trim()} className="neo-button h-12 px-6 disabled:opacity-60">
                <Save size={17} /> {emailChanging ? t(lang, "profile.saving") : t(lang, "profile.sendConfirmLink")}
              </button>
            </form>
          </section>)}

          {hasEmailLogin && (<section aria-label={t(lang, "profile.changePasswordTitle")} className="hub-card p-6 sm:p-7">
            <h2 className="flex items-center gap-2 text-lg font-black text-[var(--foreground)]">
              <Lock size={18} className="text-[var(--primary)]" /> {t(lang, "profile.changePasswordTitle")}
            </h2>
            <form onSubmit={changePassword} className="mt-5 space-y-4">
              <div>
                <label htmlFor="profile-current-password" className="block text-sm font-black text-[var(--foreground)]">{t(lang, "profile.currentPassword")}</label>
                <input
                  id="profile-current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  type="password"
                  autoComplete="current-password"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="profile-new-password" className="block text-sm font-black text-[var(--foreground)]">{t(lang, "profile.newPassword")}</label>
                <input
                  id="profile-new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  type="password"
                  autoComplete="new-password"
                  className={inputCls}
                />
              </div>
              <div>
                <label htmlFor="profile-confirm-password" className="block text-sm font-black text-[var(--foreground)]">{t(lang, "profile.confirmNewPassword")}</label>
                <input
                  id="profile-confirm-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  type="password"
                  autoComplete="new-password"
                  className={inputCls}
                />
              </div>
              <button type="submit" disabled={pwChanging || !currentPassword || !newPassword || !confirmPassword} className="neo-button h-12 px-6 disabled:opacity-60">
                <Save size={17} /> {pwChanging ? t(lang, "profile.saving") : t(lang, "profile.changePassword")}
              </button>
            </form>
          </section>)}
          {!hasEmailLogin && (
            <section className="hub-card p-6 sm:p-7">
              <p className="text-sm leading-6 text-[var(--muted)]">{t(lang, "profile.googleAccountNote")}</p>
            </section>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          <section aria-label={t(lang, "profile.notifLabel")} className="hub-card p-6">
            <h2 className="flex items-center gap-2 text-base font-black text-[var(--foreground)]">
              <Bell size={18} className="text-[var(--primary)]" /> {t(lang, "profile.notifLabel")}
            </h2>
            <label htmlFor="profile-tg-chat-id" className="mt-5 block text-sm font-black text-[var(--foreground)]">{t(lang, "profile.tgChatId")}</label>
            <input
              id="profile-tg-chat-id"
              value={telegramChatId}
              onChange={(e) => setTelegramChatId(e.target.value)}
              type="text"
              placeholder={t(lang, "profile.tgChatIdPlaceholder")}
              className={inputCls}
            />
            <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
              {t(lang, "profile.tgChatIdHelp")}
            </p>
            <label htmlFor="profile-discord-id" className="mt-5 block text-sm font-black text-[var(--foreground)]">{t(lang, "profile.discordId")}</label>
            <input
              id="profile-discord-id"
              value={discordId}
              onChange={(e) => setDiscordId(e.target.value)}
              type="text"
              inputMode="numeric"
              placeholder={t(lang, "profile.discordIdPlaceholder")}
              className={inputCls}
            />
            <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
              {t(lang, "profile.discordIdHelp")}
            </p>
            <p className="mt-5 text-sm font-black text-[var(--foreground)]">{t(lang, "profile.viaEmail")}</p>
            <div className="mt-2 space-y-2.5">
              {NOTIF_KINDS.map((item) => (
                <label key={item.key} className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--foreground)]">
                  <input type="checkbox" checked={notifPrefs.email[item.key]} onChange={() => toggleNotif("email", item.key)} className="size-4 accent-[var(--primary)]" />
                  {t(lang, item.labelKey)}
                </label>
              ))}
            </div>
            <p className="mt-5 text-sm font-black text-[var(--foreground)]">{t(lang, "profile.viaTelegram")}</p>
            <div className="mt-2 space-y-2.5">
              {NOTIF_KINDS.map((item) => (
                <label key={item.key} className={`flex items-center gap-2.5 text-sm ${telegramChatId.trim() ? "cursor-pointer text-[var(--foreground)]" : "cursor-not-allowed text-[var(--muted)]"}`}>
                  <input type="checkbox" checked={notifPrefs.telegram[item.key]} disabled={!telegramChatId.trim()} onChange={() => toggleNotif("telegram", item.key)} className="size-4 accent-[var(--primary)]" />
                  {t(lang, item.labelKey)}
                </label>
              ))}
            </div>
            {!telegramChatId.trim() && <p className="mt-1.5 text-xs text-[var(--muted)]">{t(lang, "profile.notifNeedTelegramId")}</p>}
            <p className="mt-5 text-sm font-black text-[var(--foreground)]">{t(lang, "profile.viaDiscord")}</p>
            <div className="mt-2 space-y-2.5">
              {NOTIF_KINDS.map((item) => (
                <label key={item.key} className={`flex items-center gap-2.5 text-sm ${discordId.trim() ? "cursor-pointer text-[var(--foreground)]" : "cursor-not-allowed text-[var(--muted)]"}`}>
                  <input type="checkbox" checked={notifPrefs.discord[item.key]} disabled={!discordId.trim()} onChange={() => toggleNotif("discord", item.key)} className="size-4 accent-[var(--primary)]" />
                  {t(lang, item.labelKey)}
                </label>
              ))}
            </div>
            {!discordId.trim() && <p className="mt-1.5 text-xs text-[var(--muted)]">{t(lang, "profile.notifNeedDiscordId")}</p>}
            <button type="button" disabled={notifSaving} onClick={() => void saveNotifSettings()} className="neo-button mt-5 h-11 w-full justify-center disabled:opacity-60">
              <Save size={16} /> {notifSaving ? t(lang, "profile.saving") : t(lang, "profile.saveChanges")}
            </button>
          </section>

          <section aria-label={t(lang, "profile.apiKeyLabel")} className="hub-card p-6">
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
