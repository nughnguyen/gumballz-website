import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/utils/adminAuth";
import { serverSupabase } from "@/app/utils/supabaseServer";
import { normalizeAppLicenseCatalog } from "@/app/lib/app-license-catalog";

export const dynamic = "force-dynamic";

const textKeys = ["announcement", "support_email", "discord_url", "telegram_url", "zalo_url"] as const;

function maskAccount(account: string) {
  const clean = account.replace(/\s/g, "");
  if (clean.length <= 6) return "******";
  return `${clean.slice(0, 2)}******${clean.slice(-4)}`;
}

function envReference() {
  const bankAccount = process.env.BANK_ACCOUNT_NO || "";
  const bankAccount2 = process.env.BANK_ACCOUNT_NO_2 || "";
  return {
    bank: {
      configured: Boolean(process.env.BANK_ID && bankAccount && process.env.BANK_ACCOUNT_NAME),
      bankId: process.env.BANK_ID || "",
      accountMasked: bankAccount ? maskAccount(bankAccount) : "",
      holderName: process.env.BANK_ACCOUNT_NAME || "",
      automatic: process.env.BANK_AUTOMATIC !== "false",
    },
    bank2: {
      configured: Boolean(process.env.BANK_ID_2 && bankAccount2 && process.env.BANK_ACCOUNT_NAME_2),
      bankId: process.env.BANK_ID_2 || "",
      accountMasked: bankAccount2 ? maskAccount(bankAccount2) : "",
      holderName: process.env.BANK_ACCOUNT_NAME_2 || "",
      automatic: process.env.BANK_2_AUTOMATIC === "true",
    },
    payos: { configured: Boolean(process.env.PAYOS_CLIENT_ID && process.env.PAYOS_API_KEY && process.env.PAYOS_CHECKSUM_KEY) },
    sepay: { configured: Boolean(process.env.SEPAY_WEBHOOK_SECRET || process.env.SEPAY_API_KEY) },
    momo: { configured: Boolean(process.env.MOMO_ACCESS_KEY && process.env.MOMO_SECRET_KEY), phoneConfigured: Boolean(process.env.MOMO_PHONE) },
    adminCount: (process.env.ADMIN_EMAILS || "").split(",").map((e) => e.trim()).filter(Boolean).length,
    appLicenses: {
      aiStudioSigningKeyConfigured: Boolean(process.env.GZ_AI_STUDIO_LICENSE_PRIVATE_KEY),
      tiktokManagerSigningKeyConfigured: Boolean(process.env.GZ_TIKTOK_SHOP_LICENSE_PRIVATE_KEY),
      rateLimitConfigured: Boolean(process.env.RATE_LIMIT_HMAC_SECRET),
    },
    // Env values are the defaults shown on the contact page when no DB setting exists.
    contactDefaults: {
      discord: process.env.NEXT_PUBLIC_DISCORD_URL || "",
      telegram: process.env.NEXT_PUBLIC_TELEGRAM_URL || "",
      zalo: process.env.NEXT_PUBLIC_ZALO_URL || "",
    },
  };
}

export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const { data, error } = await serverSupabase.from("site_settings").select("key,value,updated_at");
  if (error) {
    // Table missing (migration not applied yet) is not fatal: show env reference
    // and empty settings so the page still renders.
    return NextResponse.json(
      { success: true, settings: {}, settingsMissing: true, env: envReference() },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const settings: Record<string, unknown> = {};
  for (const row of data || []) settings[row.key] = row.value;
  return NextResponse.json(
    { success: true, settings, settingsMissing: false, env: envReference() },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const body = await request.json().catch(() => null);
  const key = typeof body?.key === "string" ? body.key : "";
  const value = body?.value;
  if (!key || value === undefined || value === null || typeof value !== "object") {
    return NextResponse.json({ success: false, error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }

  let stored: Record<string, unknown>;
  if ((textKeys as readonly string[]).includes(key)) {
    const field = key === "announcement" ? "text" : key === "support_email" ? "email" : "url";
    const text = typeof (value as Record<string, unknown>)[field] === "string" ? ((value as Record<string, unknown>)[field] as string).trim() : "";
    if (text.length > 500) return NextResponse.json({ success: false, error: "Giá trị quá dài (tối đa 500 ký tự)." }, { status: 400 });
    if (key === "support_email" && text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) {
      return NextResponse.json({ success: false, error: "Email hỗ trợ không hợp lệ." }, { status: 400 });
    }
    if ((key === "discord_url" || key === "telegram_url" || key === "zalo_url") && text && !/^https?:\/\//i.test(text)) {
      return NextResponse.json({ success: false, error: "Link phải bắt đầu bằng http:// hoặc https://." }, { status: 400 });
    }
    stored = { [field]: text };
  } else if (key === "display_bank") {
    const v = value as Record<string, unknown>;
    const bankId = typeof v.bankId === "string" ? v.bankId.trim() : "";
    const account = typeof v.account === "string" ? v.account.trim() : "";
    const name = typeof v.name === "string" ? v.name.trim() : "";
    const note = typeof v.note === "string" ? v.note.trim().slice(0, 200) : "";
    if (!bankId || !account || !name) {
      return NextResponse.json({ success: false, error: "Ngân hàng hiển thị cần mã ngân hàng, số tài khoản và tên chủ tài khoản." }, { status: 400 });
    }
    stored = { bankId, account, name, note, automatic: v.automatic === true };
  } else if (key === "app_license_catalog") {
    const catalog = normalizeAppLicenseCatalog(value);
    if (!catalog) {
      return NextResponse.json({ success: false, error: "Moi san pham can co trang thai ban va gia tu 1.000 den 50.000.000 VND." }, { status: 400 });
    }
    stored = catalog as unknown as Record<string, unknown>;
  } else {
    return NextResponse.json({ success: false, error: "Khóa cài đặt không được hỗ trợ." }, { status: 400 });
  }

  const { error } = await serverSupabase
    .from("site_settings")
    .upsert({ key, value: stored, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) {
    return NextResponse.json(
      { success: false, error: "Không lưu được cài đặt. Hãy chạy migration supabase_site_settings_migration.sql trên Supabase trước." },
      { status: 503 },
    );
  }
  return NextResponse.json({ success: true });
}
