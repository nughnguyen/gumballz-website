import { NextResponse } from "next/server";
import { requireAdmin, getAuthenticatedUser } from "@/app/utils/adminAuth";
import { serverSupabase } from "@/app/utils/supabaseServer";
import { sendSystemBroadcast } from "@/app/utils/broadcast";

export const dynamic = "force-dynamic";

// Danh sách thông báo hệ thống admin đã gửi (mới nhất trước).
export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false, error: "Không có quyền." }, { status: 403 });
  const { data, error } = await serverSupabase
    .from("broadcasts")
    .select("id,title,body,link,recipient_count,created_at")
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) {
    console.error("broadcasts list failed:", error.message);
    return NextResponse.json({ success: false, error: "Không tải được danh sách." }, { status: 503 });
  }
  return NextResponse.json({ success: true, items: data || [] }, { headers: { "Cache-Control": "private, no-store" } });
}

// Gửi thông báo hệ thống cho TOÀN BỘ user: chèn 1 hàng notifications
// (kind = 'system') cho mỗi tài khoản, chuông của từng người đều rung +
// hiện badge. Body: { title (1-200 ký tự), body (1-2000 ký tự),
// link? (đường dẫn nội bộ bắt đầu bằng "/", vd /contact) }.
export async function POST(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false, error: "Không có quyền." }, { status: 403 });
  const admin = await getAuthenticatedUser(request);
  const body = await request.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  const link = typeof body?.link === "string" ? body.link.trim() : "";
  if (!title || title.length > 200) return NextResponse.json({ success: false, error: "Tiêu đề từ 1 đến 200 ký tự." }, { status: 400 });
  if (!text || text.length > 2000) return NextResponse.json({ success: false, error: "Nội dung từ 1 đến 2000 ký tự." }, { status: 400 });
  if (link && (!link.startsWith("/") || link.startsWith("//") || link.length > 500)) {
    return NextResponse.json({ success: false, error: "Link phải là đường dẫn nội bộ (bắt đầu bằng /)." }, { status: 400 });
  }
  let recipientCount = 0;
  try {
    ({ recipientCount } = await sendSystemBroadcast(serverSupabase, { title, body: text, link: link || null }));
  } catch (error) {
    console.error("broadcast send failed:", error);
    return NextResponse.json({ success: false, error: error instanceof Error ? error.message : "Không gửi được thông báo." }, { status: 503 });
  }
  const { data, error } = await serverSupabase
    .from("broadcasts")
    .insert({ title, body: text, link: link || null, created_by: admin?.id ?? null, recipient_count: recipientCount })
    .select("id")
    .single();
  if (error) {
    // Thông báo đã tới tay user rồi, chỉ lỗi ghi lịch sử — vẫn báo thành công.
    console.error("broadcast history insert failed:", error.message);
    return NextResponse.json({ success: true, recipientCount });
  }
  return NextResponse.json({ success: true, id: data?.id ?? null, recipientCount });
}
