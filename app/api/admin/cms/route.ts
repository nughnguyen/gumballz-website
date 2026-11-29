// Route admin đọc/ghi một key CMS — yêu cầu admin (allowlist ADMIN_EMAILS).
// GET ?key=X → { success: true, value, exists, settingsMissing }.
// POST { key, value } → validate rồi upsert vào site_settings.
// Lỗi DB khi ghi → 503 kèm gợi ý chạy migration (y hệt settings route).
import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/utils/adminAuth";
import { getServerSupabase, serverSupabase } from "@/app/utils/supabaseServer";
import { CMS_KEYS, validateCmsValue } from "@/app/lib/cms";

export const dynamic = "force-dynamic";

const MIGRATION_ERROR =
  "Không lưu được cài đặt. Hãy chạy migration supabase_site_settings_migration.sql trên Supabase trước.";

export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const key = new URL(request.url).searchParams.get("key") || "";
  if (!key || !(CMS_KEYS as readonly string[]).includes(key)) {
    return NextResponse.json({ success: false, error: "Khóa cài đặt không được hỗ trợ." }, { status: 400 });
  }
  try {
    const supabase = getServerSupabase();
    const { data, error } = await supabase.from("site_settings").select("value").eq("key", key).maybeSingle();
    if (error) {
      return NextResponse.json({ success: true, value: null, exists: false, settingsMissing: true });
    }
    return NextResponse.json({ success: true, value: data?.value ?? null, exists: !!data, settingsMissing: false });
  } catch {
    return NextResponse.json({ success: true, value: null, exists: false, settingsMissing: true });
  }
}

export async function POST(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const body = await request.json().catch(() => null);
  const key = typeof body?.key === "string" ? body.key : "";
  const value = body?.value;
  if (!key || value === undefined || value === null || typeof value !== "object") {
    return NextResponse.json({ success: false, error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }
  const validationError = validateCmsValue(key, value);
  if (validationError) {
    return NextResponse.json({ success: false, error: validationError }, { status: 400 });
  }
  const { error } = await serverSupabase
    .from("site_settings")
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) {
    return NextResponse.json({ success: false, error: MIGRATION_ERROR }, { status: 503 });
  }
  return NextResponse.json({ success: true });
}
