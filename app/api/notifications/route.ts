import { NextResponse } from "next/server";
import { serverSupabase } from "@/app/utils/supabaseServer";
import { getAuthenticatedUser } from "@/app/utils/adminAuth";

export const dynamic = "force-dynamic";

// Danh sách thông báo trong app của user đã đăng nhập + số chưa đọc.
// Chuông ở topbar poll route này mỗi 20 giây.
export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const { data, error } = await serverSupabase
    .from("notifications")
    .select("id,title,body,kind,link,is_read,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) {
    // Bảng chưa có (migration chưa chạy) thì trả rỗng thay vì lỗi — chuông
    // vẫn hiện trạng thái trống như trước, không gãy trang.
    console.error("notifications list failed:", error.message);
    return NextResponse.json({ success: true, unread: 0, items: [] }, { headers: { "Cache-Control": "private, no-store" } });
  }
  const items = data || [];
  return NextResponse.json(
    { success: true, unread: items.filter((n) => !n.is_read).length, items },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
