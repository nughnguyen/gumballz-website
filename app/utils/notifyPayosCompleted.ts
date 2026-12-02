/**
 * Shared Discord notification for a payment auto-completed through PayOS
 * (signed webhook, or /api/check-transaction reconciliation against the
 * PayOS API). Best-effort only: a failure here must never fail the
 * payment processing itself — callers await it after the guarded status
 * UPDATE has already flipped the order to success, and only then.
 *
 * Uses the same auto-completed style as the iPhone webhook
 * (status 'approved' + autoCompleted: true): the message says the order
 * completed automatically. Like every Discord notification now, it uses
 * the gold luxury embed and tags the admin.
 */
import { buildDiscordPaymentReviewPayload, discordWebhookUrlWithComponents } from "./discordPaymentReview";
import { notifyUser } from "./notifyUser";

export type PayosCompletedNotice = {
  userId: string | null;
  amount: number;
  orderCode: string;
  transactionId: string;
};

export async function notifyPayosCompleted(notice: PayosCompletedNotice): Promise<void> {
  // Báo cho chủ giao dịch qua Telegram/Discord (theo cấu hình hồ sơ của họ).
  // Chạy độc lập với webhook Discord báo admin, và không bao giờ throw.
  await notifyUser(
    notice.userId,
    `✅ Thanh toán thành công: đơn ${notice.orderCode} — ${Number(notice.amount).toLocaleString("vi-VN")}₫. Cảm ơn bạn đã mua hàng tại GumballZ Hub!`,
    "orders",
  );
  const discordWebhookUrl = process.env.DISCORD_PAYMENT_REVIEW_WEBHOOK_URL;
  if (!discordWebhookUrl) return;
  try {
    const response = await fetch(discordWebhookUrlWithComponents(discordWebhookUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        buildDiscordPaymentReviewPayload({
          userId: notice.userId,
          amount: notice.amount,
          orderCode: notice.orderCode,
          transactionId: notice.transactionId,
          status: "approved",
          autoCompleted: true,
          autoCompletedVia: "payos",
          timestamp: new Date().toISOString(),
        }),
      ),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) console.error("PayOS Discord notification failed:", response.status);
  } catch (error) {
    console.error("PayOS Discord notification failed:", error);
  }
}
