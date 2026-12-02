"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Save, Settings } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { APP_LICENSE_PRODUCTS, DEFAULT_APP_LICENSE_CATALOG, normalizeAppLicenseCatalog, type AppLicenseCatalog, type AppLicenseProductId } from "@/app/lib/app-license-catalog";

type EnvInfo = {
  bank: { configured: boolean; bankId: string; accountMasked: string; holderName: string; automatic: boolean };
  bank2: { configured: boolean; bankId: string; accountMasked: string; holderName: string; automatic: boolean };
  payos: { configured: boolean };
  sepay: { configured: boolean };
  momo: { configured: boolean; phoneConfigured: boolean };
  appLicenses: { aiStudioSigningKeyConfigured: boolean; tiktokManagerSigningKeyConfigured: boolean; rateLimitConfigured: boolean };
  adminCount: number;
  contactDefaults: { discord: string; telegram: string; zalo: string };
};

const field = "neo-field mt-1 w-full";

export default function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, Record<string, string>>>({});
  const [env, setEnv] = useState<EnvInfo | null>(null);
  const [settingsMissing, setSettingsMissing] = useState(false);
  const [licenseCatalog, setLicenseCatalog] = useState<AppLicenseCatalog>(DEFAULT_APP_LICENSE_CATALOG);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [note, setNote] = useState("");

  const fetchSettings = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    const r = await fetch("/api/admin/settings", { headers: { Authorization: `Bearer ${data.session?.access_token || ""}` }, cache: "no-store" });
    const d = await r.json();
    if (!r.ok || !d.success) throw new Error(d.error || "Không tải được cài đặt.");
    return d as { settings?: Record<string, Record<string, string>>; env?: EnvInfo; settingsMissing?: boolean };
  }, []);

  const applySettings = useCallback((d: { settings?: Record<string, Record<string, string>>; env?: EnvInfo; settingsMissing?: boolean }) => {
    setSettings((d.settings || {}) as Record<string, Record<string, string>>);
    setLicenseCatalog(normalizeAppLicenseCatalog(d.settings?.app_license_catalog) || DEFAULT_APP_LICENSE_CATALOG);
    setEnv(d.env || null);
    setSettingsMissing(Boolean(d.settingsMissing));
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const d = await fetchSettings();
        if (!active) return;
        applySettings(d);
      } catch (e) { if (active) setNote(e instanceof Error ? e.message : "Không tải được cài đặt."); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [fetchSettings, applySettings]);

  async function load() {
    try {
      const d = await fetchSettings();
      applySettings(d);
    } catch (e) { setNote(e instanceof Error ? e.message : "Không tải được cài đặt."); }
    finally { setLoading(false); }
  }

  async function save(key: string, value: Record<string, unknown>) {
    setBusy(key); setLoading(true); setNote("");
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/admin/settings", { method: "POST", headers: { Authorization: `Bearer ${data.session?.access_token || ""}`, "Content-Type": "application/json" }, body: JSON.stringify({ key, value }) });
      const d = await r.json();
      if (!r.ok || !d.success) throw new Error(d.error || "Không lưu được cài đặt.");
      setNote("Đã lưu cài đặt.");
      await load();
    } catch (e) { setNote(e instanceof Error ? e.message : "Không lưu được cài đặt."); }
    finally { setBusy(""); }
  }

  function textForm(key: string, label: string, fieldName: string, placeholder: string, inputType = "text") {
    const current = settings[key]?.[fieldName] || "";
    return <form onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const fd = new FormData(e.currentTarget); void save(key, { [fieldName]: String(fd.get("value") || "") }); }} className="space-y-2">
      <label className="text-sm font-bold">{label}<input name="value" type={inputType} defaultValue={current} key={current} placeholder={placeholder} className={field}/></label>
      <button disabled={busy === key} className="neo-button min-h-10 px-4 py-2 text-sm disabled:opacity-50"><Save size={15}/>{busy === key ? "Đang lưu…" : "Lưu"}</button>
    </form>;
  }

  const bank: { bankId?: string; account?: string; name?: string; note?: string; automatic?: boolean } = (settings.display_bank || {}) as { bankId?: string; account?: string; name?: string; note?: string; automatic?: boolean };
  async function saveLicenseCatalog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await save("app_license_catalog", licenseCatalog as unknown as Record<string, unknown>);
  }

  function updateLicenseProduct(id: AppLicenseProductId, update: Partial<AppLicenseCatalog["products"][AppLicenseProductId]>) {
    setLicenseCatalog(current => ({ ...current, products: { ...current.products, [id]: { ...current.products[id], ...update } } }));
  }
  return <div className="mx-auto max-w-6xl space-y-6">
    <header><span className="neo-badge"><Settings size={15}/> CÀI ĐẶT HỆ THỐNG</span><h1 className="mt-3 text-3xl font-black uppercase">Cài đặt</h1><p className="mt-2 text-sm font-semibold text-[var(--muted)]">Thông báo, liên hệ hỗ trợ và ngân hàng hiển thị khi thanh toán. Khóa bí mật và cổng thanh toán vẫn nằm trong biến môi trường.</p></header>

    {settingsMissing && <p className="neo-callout neo-callout-warning text-sm font-bold">Bảng site_settings chưa có trên Supabase — hãy chạy migration supabase_site_settings_migration.sql rồi tải lại trang để lưu được cài đặt. Phần tham chiếu bên dưới vẫn hiển thị bình thường.</p>}
    {note && <p role="status" className="neo-callout text-sm font-bold">{note}</p>}
    {loading && <p className="text-sm font-bold">Đang tải cài đặt…</p>}

    <section className="neo-card space-y-5 p-5 sm:p-6">
      <div><h2 className="text-xl font-black">Bán license ứng dụng</h2><p className="mt-1 text-sm font-semibold text-[var(--muted)]">Bật/tắt sản phẩm và chỉnh giá. Key vẫn được ký ở server bằng private key trong biến môi trường; phần này không hiển thị hoặc thay đổi private key.</p></div>
      <form onSubmit={saveLicenseCatalog} className="space-y-4">
        {(Object.keys(APP_LICENSE_PRODUCTS) as AppLicenseProductId[]).map(id => {
          const config = licenseCatalog.products[id];
          return <div key={id} className="grid gap-4 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-4 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-end">
            <div><p className="font-black">{APP_LICENSE_PRODUCTS[id].title}</p><p className="mt-1 text-xs font-semibold text-[var(--muted)]">Machine-bound, perpetual activation</p><label className="mt-3 inline-flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={config.enabled} onChange={event => updateLicenseProduct(id, { enabled: event.target.checked })} className="size-4 accent-[var(--primary)]"/> Đang mở bán</label></div>
            <label className="text-sm font-bold">Giá (VND)<input type="number" required min={1000} max={50000000} step={1000} value={config.priceVnd} onChange={event => updateLicenseProduct(id, { priceVnd: Number(event.target.value) })} className={field}/></label>
          </div>;
        })}
        <button disabled={busy === "app_license_catalog"} className="neo-button min-h-10 px-4 py-2 text-sm disabled:opacity-50"><Save size={15}/>{busy === "app_license_catalog" ? "Đang lưu…" : "Lưu cấu hình license"}</button>
      </form>
      <div className="grid gap-2 text-xs font-semibold text-[var(--muted)] sm:grid-cols-3">
        <p>Signing key AI Studio: {env?.appLicenses.aiStudioSigningKeyConfigured ? "Đã cấu hình" : "Chưa cấu hình"}</p>
        <p>Signing key TikTok Manager: {env?.appLicenses.tiktokManagerSigningKeyConfigured ? "Đã cấu hình" : "Chưa cấu hình"}</p>
        <p>Rate limit secret: {env?.appLicenses.rateLimitConfigured ? "Đã cấu hình" : "Chưa cấu hình"}</p>
      </div>
    </section>

    <section className="neo-card space-y-6 p-5 sm:p-6">
      <h2 className="text-xl font-black">Nội dung hiển thị</h2>
      <form onSubmit={(e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const fd = new FormData(e.currentTarget); void save("announcement", { text: String(fd.get("value") || "") }); }} className="space-y-2">
        <label className="text-sm font-bold">Thông báo trên trang (để trống là ẩn)<textarea name="value" defaultValue={settings.announcement?.text || ""} key={settings.announcement?.text || ""} rows={2} maxLength={500} placeholder="Ví dụ: Bảo trì hệ thống từ 23:00 đến 23:30." className={field}/></label>
        <button disabled={busy === "announcement"} className="neo-button min-h-10 px-4 py-2 text-sm disabled:opacity-50"><Save size={15}/>{busy === "announcement" ? "Đang lưu…" : "Lưu"}</button>
      </form>
      <div className="grid gap-5 md:grid-cols-2">
        {textForm("support_email", "Email hỗ trợ", "email", "contact.gumballz@gmail.com", "email")}
        {textForm("discord_url", "Link Discord", "url", "https://discord.gg/…")}
        {textForm("telegram_url", "Link Telegram", "url", "https://t.me/…")}
        {textForm("zalo_url", "Link Zalo", "url", "https://zalo.me/…")}
      </div>
      <p className="text-xs font-semibold text-[var(--muted)]">Mặc định khi chưa lưu: dùng link liên hệ trong biến môi trường NEXT_PUBLIC_DISCORD_URL / NEXT_PUBLIC_TELEGRAM_URL / NEXT_PUBLIC_ZALO_URL{env ? ` (hiện tại: ${[env.contactDefaults.discord, env.contactDefaults.telegram, env.contactDefaults.zalo].filter(Boolean).join(", ") || "chưa đặt"})` : ""}.</p>
    </section>

    <section className="neo-card space-y-5 p-5 sm:p-6">
      <h2 className="text-xl font-black">Ngân hàng hiển thị khi thanh toán</h2>
      <p className="text-sm font-semibold text-[var(--muted)]">Tài khoản dưới đây sẽ thay thế ngân hàng chính trong biến môi trường ở trang thanh toán. Để trống cả 3 ô rồi lưu là không đổi. Số tài khoản thật chỉ dùng để hiển thị cho khách chuyển khoản — giống như trang thanh toán hiện tại vẫn hiển thị.</p>
      <form onSubmit={(e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const bankId = String(fd.get("bankId") || "").trim();
        const account = String(fd.get("account") || "").trim();
        const name = String(fd.get("name") || "").trim();
        if (!bankId && !account && !name) { setNote("Chưa nhập gì để lưu."); return; }
        void save("display_bank", { bankId, account, name, note: String(fd.get("note") || ""), automatic: fd.get("automatic") === "on" });
      }} className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-bold">Mã ngân hàng (BANK_ID)<input name="bankId" defaultValue={bank.bankId || ""} key={bank.bankId || ""} placeholder="Ví dụ: 970436" className={field}/></label>
        <label className="text-sm font-bold">Số tài khoản<input name="account" defaultValue={bank.account || ""} key={bank.account || ""} placeholder="Số tài khoản nhận tiền" className={field}/></label>
        <label className="text-sm font-bold">Tên chủ tài khoản<input name="name" defaultValue={bank.name || ""} key={bank.name || ""} placeholder="NGUYEN VAN A" className={field}/></label>
        <label className="text-sm font-bold">Ghi chú hiển thị<input name="note" defaultValue={bank.note || ""} key={bank.note || ""} placeholder="Ví dụ: Chuyển khoản 24/7" className={field}/></label>
        <label className="flex cursor-pointer items-center gap-3 text-sm font-bold sm:col-span-2"><input type="checkbox" name="automatic" defaultChecked={bank.automatic !== false} className="size-5 accent-[var(--primary)]"/> Xác nhận tự động (nếu cổng thanh toán hỗ trợ)</label>
        <button disabled={busy === "display_bank"} className="neo-button sm:col-span-2 disabled:opacity-50"><Save size={17}/>{busy === "display_bank" ? "Đang lưu…" : "Lưu ngân hàng hiển thị"}</button>
      </form>
      {bank.bankId && <p className="text-sm font-bold">Đang áp dụng: {bank.bankId} · {bank.account} · {bank.name}</p>}
    </section>

    <section className="neo-card space-y-4 p-5 sm:p-6">
      <h2 className="text-xl font-black">Tham chiếu thanh toán (chỉ đọc)</h2>
      <p className="text-sm font-semibold text-[var(--muted)]">Thông tin lấy từ biến môi trường — sửa bằng cách đổi env trên máy chủ/Vercel rồi deploy lại. Không hiển thị khóa bí mật ở đây.</p>
      {env ? <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl bg-[var(--background)] p-4"><dt className="font-bold text-[var(--muted)]">Ngân hàng chính (env)</dt><dd className="mt-1 font-black">{env.bank.configured ? `${env.bank.bankId} · ${env.bank.accountMasked} · ${env.bank.holderName} · ${env.bank.automatic ? "Tự động" : "Duyệt tay"}` : "Chưa cấu hình"}</dd></div>
        <div className="rounded-xl bg-[var(--background)] p-4"><dt className="font-bold text-[var(--muted)]">Ngân hàng phụ (env)</dt><dd className="mt-1 font-black">{env.bank2.configured ? `${env.bank2.bankId} · ${env.bank2.accountMasked} · ${env.bank2.holderName}` : "Chưa cấu hình"}</dd></div>
        <div className="rounded-xl bg-[var(--background)] p-4"><dt className="font-bold text-[var(--muted)]">PayOS</dt><dd className="mt-1 font-black">{env.payos.configured ? "Đã cấu hình" : "Chưa cấu hình"}</dd></div>
        <div className="rounded-xl bg-[var(--background)] p-4"><dt className="font-bold text-[var(--muted)]">SePay</dt><dd className="mt-1 font-black">{env.sepay.configured ? "Đã cấu hình" : "Chưa cấu hình"}</dd></div>
        <div className="rounded-xl bg-[var(--background)] p-4"><dt className="font-bold text-[var(--muted)]">MoMo</dt><dd className="mt-1 font-black">{env.momo.configured ? `Đã cấu hình${env.momo.phoneConfigured ? " · đã có số điện thoại" : ""}` : "Chưa cấu hình"}</dd></div>
        <div className="rounded-xl bg-[var(--background)] p-4"><dt className="font-bold text-[var(--muted)]">Tài khoản admin (ADMIN_EMAILS)</dt><dd className="mt-1 font-black">{env.adminCount} email trong danh sách cho phép — sửa trong biến môi trường.</dd></div>
      </dl> : <p className="text-sm font-bold">Chưa tải được thông tin môi trường.</p>}
    </section>
  </div>;
}
