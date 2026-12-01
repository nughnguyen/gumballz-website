import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/utils/adminAuth";
import { serverSupabase } from "@/app/utils/supabaseServer";

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Admin xoa 1 tin nhan: DELETE /api/community-chat/<id> (Bearer token). */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) return NextResponse.json({ success: false, error: "Id tin nhắn không hợp lệ." }, { status: 400 });
  const isAdmin = await requireAdmin(_request);
  if (!isAdmin) return NextResponse.json({ success: false, error: "Chỉ admin mới xoá được tin nhắn." }, { status: 403 });
  const { data, error } = await serverSupabase
    .from("community_chat_messages")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    if (error.code === "42P01") return NextResponse.json({ success: false, error: "Chat cộng đồng chưa được bật." }, { status: 503 });
    return NextResponse.json({ success: false, error: "Không xoá được tin nhắn." }, { status: 503 });
  }
  if (!data) return NextResponse.json({ success: false, error: "Không tìm thấy tin nhắn." }, { status: 404 });
  return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
}
