import { NextResponse } from "next/server";
import { serverSupabase } from "@/app/utils/supabaseServer";
import { checkRateLimit, rateLimitResponse } from "@/app/utils/rateLimit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const rate = await checkRateLimit(request, "manual-payment-review-request", 5, 3600);
  if (!rate.allowed) return rateLimitResponse(rate);

  const body = await request.json().catch(() => null);
  const id = typeof body?.transactionId === "string" ? body.transactionId : "";
  const code = typeof body?.content === "string" ? body.content.trim() : "";
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^[A-Za-z0-9_-]{4,80}$/.test(code)) {
    return NextResponse.json({ success: false, error: "Thông tin giao dịch không hợp lệ." }, { status: 400 });
  }

  const { data: transaction, error } = await serverSupabase
    .from("transactions")
    .select("id,user_id,status,method,description,amount,metadata")
    .eq("id", id)
    .eq("description", code)
    .maybeSingle();
  if (error || !transaction) return NextResponse.json({ success: false, error: "Không tìm thấy giao dịch." }, { status: 404 });
  const metadata = transaction.metadata || {};
  const isBankTransfer = transaction.method === "Banking" || (transaction.method == null && metadata.type === "minecraft");
  if (!isBankTransfer) return NextResponse.json({ success: false, error: "Chỉ hỗ trợ gửi yêu cầu duyệt cho giao dịch chuyển khoản ngân hàng." }, { status: 400 });
  if (!["pending", "expired"].includes(transaction.status)) return NextResponse.json({ success: false, error: "Giao dịch không còn ở trạng thái chờ." }, { status: 409 });

  if (metadata.manual_review_requested === true && transaction.status === "pending") {
    return NextResponse.json({ success: true, status: "pending_review" });
  }
  const { data: updated, error: updateError } = await serverSupabase
    .from("transactions")
    .update({ status: "pending", metadata: { ...metadata, manual_review_requested: true, manual_review_requested_at: new Date().toISOString() } })
    .eq("id", transaction.id)
    .in("status", ["pending", "expired"])
    .select("id")
    .maybeSingle();

  if (updateError) return NextResponse.json({ success: false, error: "Không gửi được yêu cầu. Vui lòng thử lại." }, { status: 503 });
  if (!updated) return NextResponse.json({ success: false, error: "Giao dịch vừa được cập nhật. Hãy tải lại trang." }, { status: 409 });
  const discordWebhookUrl = process.env.DISCORD_PAYMENT_REVIEW_WEBHOOK_URL;
  if (discordWebhookUrl) {
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
      const discordResponse = await fetch(discordWebhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: "<@561443914062757908> Có đơn giao dịch đang chờ bạn duyệt.",
          embeds: [{
            author: { name: "GumballZ Hub • Thanh toán" },
            title: "Đơn giao dịch đang chờ duyệt",
            description: "Có người vừa chuyển khoản. Vào trang admin để kiểm tra và duyệt đơn.",
            color: 0xffc83d,
            fields: [
              { name: "Người gửi", value: transaction.user_id ? `Tài khoản website \`${transaction.user_id}\`` : "Khách", inline: true },
              { name: "Số tiền", value: `${Number(transaction.amount).toLocaleString("vi-VN")} đ`, inline: true },
              { name: "Thời gian", value: new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }), inline: true },
              { name: "Nội dung chuyển khoản / mã đơn", value: `\`${transaction.description}\`` },
              { name: "Transaction ID", value: `\`${transaction.id}\`` },
              { name: "Trạng thái", value: "🟡 Chờ duyệt", inline: true },
            ],
            footer: { text: "GumballZ Hub • Chờ duyệt" },
            timestamp: new Date().toISOString(),
            ...(appUrl ? { url: `${appUrl}/admin` } : {}),
          }],
          allowed_mentions: { parse: [], users: ["561443914062757908"] },
        }),
        signal: AbortSignal.timeout(5000),
      });
      if (!discordResponse.ok) console.error("Discord payment review notification failed:", discordResponse.status);
    } catch (discordError) {
      console.error("Discord payment review notification failed:", discordError);
    }
  }

  return NextResponse.json({ success: true, status: "pending_review" });
}
