// Route công khai đọc cài đặt CMS (hiển thị) — KHÔNG auth.
// Chỉ trả các key trong whitelist CMS_KEYS; key lạ bị bỏ qua (không 400).
// Thiếu env / thiếu bảng / lỗi DB → 200 { success: true, settings: {}, settingsMissing: true }.
// Không bao giờ 500, không lộ bí mật.
import { NextResponse } from "next/server";
import { CMS_KEYS } from "@/app/lib/cms";
import { getServerSupabase } from "@/app/utils/supabaseServer";

export const dynamic = "force-dynamic";

const CACHE_HEADERS = { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" };

function missing() {
  return NextResponse.json({ success: true, settings: {}, settingsMissing: true }, { headers: CACHE_HEADERS });
}

export async function GET(request: Request) {
  try {
    const keysParam = new URL(request.url).searchParams.get("keys") || "";
    const keys = [...new Set(keysParam.split(",").map((k) => k.trim()).filter(Boolean))].filter((k) =>
      (CMS_KEYS as readonly string[]).includes(k),
    );
    if (keys.length === 0) {
      return NextResponse.json({ success: true, settings: {}, settingsMissing: false }, { headers: CACHE_HEADERS });
    }
    let supabase;
    try {
      supabase = getServerSupabase();
    } catch {
      return missing();
    }
    const { data, error } = await supabase.from("site_settings").select("key,value").in("key", keys);
    if (error) return missing();
    const settings: Record<string, unknown> = {};
    for (const row of data || []) settings[row.key] = row.value;
    return NextResponse.json({ success: true, settings, settingsMissing: false }, { headers: CACHE_HEADERS });
  } catch {
    return missing();
  }
}
