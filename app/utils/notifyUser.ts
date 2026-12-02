/**
 * Báo cho 1 user qua Telegram / Discord theo cấu hình trong hồ sơ của họ
 * (user_metadata: telegram_chat_id, discord_id, notif_prefs) + ghi thêm
 * 1 bản ghi thông báo trong app (bảng notifications — chuông ở topbar).
 *
 * Cần env: TELEGRAM_BOT_TOKEN (bot Telegram, tạo qua @BotFather) và
 * DISCORD_BOT_TOKEN (bot Discord, tạo ở discord.com/developers — bot phải
 * mở được DM với user, tức user từng nhắn cho bot hoặc chung server).
 * Cần bảng notifications (supabase_notifications_migration.sql) — chưa
 * chạy migration thì phần ghi trong app im lặng bỏ qua, Telegram/Discord
 * vẫn gửi bình thường.
 *
 * Best-effort tuyệt đối: thiếu token/ID/prefs tắt/lỗi mạng đều im lặng bỏ
 * qua, KHÔNG BAO GIỜ throw — luồng gọi (webhook/duyệt tay/giao acc) không
 * được gãy vì thông báo.
 */
import { serverSupabase } from "./supabaseServer";

export type NotifyKind = "orders" | "messages" | "system";

type ChannelPrefs = { orders?: boolean; messages?: boolean; system?: boolean };
type NotifPrefs = { email?: ChannelPrefs; telegram?: ChannelPrefs; discord?: ChannelPrefs };

function prefsOf(meta: Record<string, unknown>): NotifPrefs {
  const raw = meta?.notif_prefs;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return raw as NotifPrefs;
}

/** Gửi 1 tin Telegram qua Bot API. Trả false khi thiếu token/ID hoặc lỗi. */
export async function sendTelegramMessage(chatId: string, text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token || !chatId.trim()) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId.trim(), text }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error("Telegram notify failed:", res.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Telegram notify failed:", error);
    return false;
  }
}

/** Gửi 1 DM Discord qua bot token: mở kênh DM với user rồi gửi tin. */
export async function sendDiscordDM(discordUserId: string, text: string): Promise<boolean> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token || !discordUserId.trim()) return false;
  try {
    const channelRes = await fetch("https://discord.com/api/v10/users/@me/channels", {
      method: "POST",
      headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ recipient_id: discordUserId.trim() }),
      signal: AbortSignal.timeout(5000),
    });
    if (!channelRes.ok) {
      console.error("Discord DM open channel failed:", channelRes.status);
      return false;
    }
    const channel = (await channelRes.json().catch(() => null)) as { id?: string } | null;
    if (!channel?.id) {
      console.error("Discord DM open channel: no channel id");
      return false;
    }
    const msgRes = await fetch(`https://discord.com/api/v10/channels/${channel.id}/messages`, {
      method: "POST",
      headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ content: text }),
      signal: AbortSignal.timeout(5000),
    });
    if (!msgRes.ok) {
      console.error("Discord DM send failed:", msgRes.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Discord DM notify failed:", error);
    return false;
  }
}

const NOTIF_TITLE: Record<NotifyKind, string> = {
  orders: "Đơn hàng",
  messages: "Tin nhắn mới",
  system: "Thông báo hệ thống",
};

const NOTIF_LINK: Record<NotifyKind, string | null> = {
  orders: "/history",
  messages: "/messages",
  system: null,
};

/** Ghi 1 bản ghi thông báo trong app (chuông ở topbar). Best-effort: bảng
 * chưa có (migration chưa chạy) thì im lặng bỏ qua, không throw. */
async function insertInAppNotification(userId: string, text: string, kind: NotifyKind, link?: string | null): Promise<void> {
  try {
    const { error } = await serverSupabase.from("notifications").insert({
      user_id: userId,
      title: NOTIF_TITLE[kind],
      body: text,
      kind,
      link: link === undefined ? NOTIF_LINK[kind] : link,
    });
    if (error) console.error("in-app notify insert failed:", error.message);
  } catch (error) {
    console.error("in-app notify insert failed:", error);
  }
}

/**
 * Báo cho 1 user (theo user_id) qua các kênh họ đã bật trong hồ sơ.
 * kind: 'orders' = trạng thái đơn hàng, 'messages' = tin nhắn mới,
 * 'system' = thông báo hệ thống. Luôn ghi thêm 1 bản ghi thông báo trong
 * app (chuông ở topbar) — kênh web không nằm trong notif_prefs.
 */
export async function notifyUser(userId: string | null | undefined, text: string, kind: NotifyKind, link?: string | null): Promise<void> {
  if (!userId) return;
  try {
    const { data, error } = await serverSupabase.auth.admin.getUserById(userId);
    if (error || !data?.user) return;
    const meta = (data.user.user_metadata || {}) as Record<string, unknown>;
    const prefs = prefsOf(meta);
    const jobs: Promise<boolean>[] = [];
    if (prefs.telegram?.[kind] && typeof meta.telegram_chat_id === "string" && meta.telegram_chat_id.trim()) {
      jobs.push(sendTelegramMessage(meta.telegram_chat_id.trim(), text));
    }
    if (prefs.discord?.[kind] && typeof meta.discord_id === "string" && meta.discord_id.trim()) {
      jobs.push(sendDiscordDM(meta.discord_id.trim(), text));
    }
    await Promise.all([insertInAppNotification(userId, text, kind, link), ...jobs]);
  } catch (error) {
    // Không bao giờ làm gãy luồng gọi (webhook/duyệt tay/giao acc).
    console.error("notifyUser failed:", error);
  }
}
