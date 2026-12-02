import { NextResponse } from "next/server";
import { serverSupabase } from "@/app/utils/supabaseServer";
import { getAuthenticatedUser } from "@/app/utils/adminAuth";

export const dynamic = "force-dynamic";

// Đánh dấu đã đọc: { id } cho 1 thông báo, hoặc { all: true } cho tất cả
// thông báo của user. Chỉ chạm đúng tin của chính user đó.
export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ success: false, error: "Yêu cầu không hợp lệ." }, { status: 400 });
  let query = serverSupabase.from("notifications").update({ is_read: true }).eq("user_id", user.id);
  if (body.all === true) {
    query = query.eq("is_read", false);
  } else if (typeof body.id === "string" && body.id.trim()) {
    query = query.eq("id", body.id.trim());
  } else {
    return NextResponse.json({ success: false, error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }
  const { error } = await query;
  if (error) {
    console.error("notifications read failed:", error.message);
    return NextResponse.json({ success: false, error: "Không đánh dấu đã đọc được." }, { status: 503 });
  }
  return NextResponse.json({ success: true });
}
