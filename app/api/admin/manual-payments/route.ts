import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/utils/adminAuth";
import { serverSupabase } from "@/app/utils/supabaseServer";
import { buildDiscordPaymentReviewPayload, discordWebhookUrlWithComponents } from "@/app/utils/discordPaymentReview";
import { notifyUser } from "@/app/utils/notifyUser";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const { data, error } = await serverSupabase
    .from("transactions")
    .select("id,user_id,amount,description,method,metadata,created_at,status")
    .in("status", ["pending", "failed"])
    .eq("metadata->>manual_review_requested", "true")
    .order("created_at", { ascending: true })
    .limit(100);
  if (error) return NextResponse.json({ success: false, error: "Không tải được yêu cầu duyệt." }, { status: 503 });
  return NextResponse.json({ success: true, data: data || [] }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(request: Request) {
  if (!(await requireAdmin(request))) return NextResponse.json({ success: false }, { status: 403 });
  const body = await request.json().catch(() => null);
  const id = typeof body?.transactionId === "string" ? body.transactionId : "";
  const decision = body?.decision;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["approve", "reject", "delete"].includes(decision)) {
    return NextResponse.json({ success: false, error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }

  if (decision === "delete") {
    const { error } = await serverSupabase.from("transactions").delete().eq("id", id).eq("metadata->>manual_review_requested", "true");
    if (error) return NextResponse.json({ success: false, error: "Không xóa được đơn." }, { status: 503 });
    return NextResponse.json({ success: true, status: "deleted" });
  }

  const { data: transaction, error } = await serverSupabase
    .from("transactions")
    .select("id,user_id,amount,description,method,metadata")
    .eq("id", id)
    .in("status", ["pending", "failed"])
    .eq("metadata->>manual_review_requested", "true")
    .maybeSingle();
  if (error || !transaction) return NextResponse.json({ success: false, error: "Đơn không còn chờ duyệt hoặc không tồn tại." }, { status: 409 });

  const reviewedAt = new Date().toISOString();
  const nextMetadata = {
    ...(transaction.metadata || {}),
    manual_review_status: decision === "approve" ? "approved" : "rejected",
    manual_reviewed_at: reviewedAt,
  };
  const { data: updated, error: updateError } = await serverSupabase
    .from("transactions")
    .update({ status: decision === "approve" ? "success" : "failed", metadata: nextMetadata })
    .eq("id", id)
    .in("status", ["pending", "failed"])
    .eq("metadata->>manual_review_requested", "true")
    .select("id,status")
    .maybeSingle();
  if (updateError) return NextResponse.json({ success: false, error: "Không cập nhật được đơn." }, { status: 503 });
  if (!updated) return NextResponse.json({ success: false, error: "Đơn vừa được xử lý bởi một luồng khác." }, { status: 409 });
  // Báo cho chủ đơn qua Telegram/Discord (theo cấu hình hồ sơ của họ).
  const orderLabel = transaction.description || transaction.id;
  await notifyUser(
    transaction.user_id,
    decision === "approve"
      ? `✅ Đơn ${orderLabel} của bạn đã được admin duyệt — thanh toán thành công (${Number(transaction.amount).toLocaleString("vi-VN")}₫).`
      : `❌ Đơn ${orderLabel} của bạn đã bị admin từ chối. Vui lòng liên hệ hỗ trợ nếu cần giúp đỡ.`,
    "orders",
  );
  const webhookUrl = process.env.DISCORD_PAYMENT_REVIEW_WEBHOOK_URL;
  const discordMessageId = transaction.metadata?.discord_review_message_id;
  if (webhookUrl && typeof discordMessageId === "string") {
    try {
      const discordResponse = await fetch(discordWebhookUrlWithComponents(webhookUrl, discordMessageId), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildDiscordPaymentReviewPayload({
          userId: transaction.user_id,
          amount: Number(transaction.amount),
          orderCode: transaction.description || "N/A",
          transactionId: transaction.id,
          status: decision === "approve" ? "approved" : "rejected",
          timestamp: reviewedAt,
        })),
        signal: AbortSignal.timeout(5000),
      });
      if (!discordResponse.ok) console.error("Discord payment review update failed:", discordResponse.status);
    } catch (discordError) {
      console.error("Discord payment review update failed:", discordError);
    }
  }

  return NextResponse.json({ success: true, status: updated.status });
}
