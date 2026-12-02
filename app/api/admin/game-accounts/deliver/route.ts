import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/utils/adminAuth";
import { serverSupabase } from "@/app/utils/supabaseServer";
import { notifyUser } from "@/app/utils/notifyUser";

export const dynamic = "force-dynamic";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Admin giao acc thủ công cho đơn mua acc game đã thanh toán: nhập TK/MK
 *  (+ tin nhắn cho khách) vào đúng mã đơn, khách nhận acc ngay ở trang Đã mua.
 *  Chỉ chạy khi đơn đã success — trigger giao acc tự bỏ qua UPDATE metadata
 *  trên đơn success nên không đụng kho tự động. */
export async function POST(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false, error: "Không có quyền." }, { status: 403 });
  const body = await request.json().catch(() => null);
  const transactionId = typeof body?.transactionId === "string" ? body.transactionId : "";
  const username = typeof body?.username === "string" ? body.username.trim() : "";
  const password = typeof body?.password === "string" ? body.password.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!uuidPattern.test(transactionId)) return NextResponse.json({ success: false, error: "Mã giao dịch không hợp lệ." }, { status: 400 });
  if (!username || username.length > 200 || !password || password.length > 200) return NextResponse.json({ success: false, error: "Nhập đầy đủ tài khoản và mật khẩu (tối đa 200 ký tự)." }, { status: 400 });
  if (message.length > 1000) return NextResponse.json({ success: false, error: "Tin nhắn tối đa 1000 ký tự." }, { status: 400 });

  const { data: tx, error: fetchError } = await serverSupabase.from("transactions").select("id,user_id,status,description,metadata").eq("id", transactionId).maybeSingle();
  if (fetchError || !tx) return NextResponse.json({ success: false, error: "Không tìm thấy đơn hàng." }, { status: 404 });
  if (tx.metadata?.type !== "game_account_offer_purchase") return NextResponse.json({ success: false, error: "Đơn này không phải đơn mua acc game." }, { status: 400 });
  if (tx.status !== "success") return NextResponse.json({ success: false, error: "Chỉ giao acc cho đơn đã thanh toán thành công." }, { status: 409 });

  const delivery = { username, password, delivered_at: new Date().toISOString(), delivered_by_admin: true };
  const isCommunity = tx.metadata?.offer_type === "community";
  const metadata = {
    ...(tx.metadata || {}),
    // Khớp đúng dạng trigger giao tự động: acc cộng đồng = danh sách,
    // acc lẻ/túi mù = 1 acc (để trang Đã mua không hiện trùng 2 lần).
    ...(isCommunity
      ? { game_account_deliveries: [delivery] }
      : { game_account_delivery: delivery }),
    admin_message: message || null,
    fulfillment: "manual",
  };
  const { error } = await serverSupabase.from("transactions").update({ metadata }).eq("id", transactionId).eq("status", "success");
  if (error) return NextResponse.json({ success: false, error: "Không lưu được acc đã giao." }, { status: 503 });
  // Báo cho chủ đơn qua Telegram/Discord (theo cấu hình hồ sơ của họ).
  await notifyUser(
    tx.user_id,
    `🎉 Acc của bạn đã được giao! Đơn ${tx.description || transactionId} — xem acc ở trang Đã mua (/history).${message ? ` Tin nhắn từ admin: ${message}` : ""}`,
    "orders",
  );
  return NextResponse.json({ success: true });
}
