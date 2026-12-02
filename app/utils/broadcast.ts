/**
 * Gửi thông báo hệ thống cho TOÀN BỘ user: chèn 1 hàng notifications
 * (kind = 'system') cho mỗi user, để chuông của từng người đều rung +
 * hiện badge như thông báo đơn hàng. Client là Supabase service-role
 * (bypass RLS) — nhận client qua tham số để test được với client giả.
 * opts.pageSize/batchSize chỉ dùng cho test (mặc định 1000/500).
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type BroadcastInput = { title: string; body: string; link?: string | null };

export async function sendSystemBroadcast(
  client: SupabaseClient,
  input: BroadcastInput,
  opts?: { pageSize?: number; batchSize?: number },
): Promise<{ recipientCount: number }> {
  const pageSize = opts?.pageSize ?? 1000;
  const batchSize = opts?.batchSize ?? 500;
  const rows: { user_id: string; title: string; body: string; kind: string; link: string | null }[] = [];
  let page = 1;
  for (;;) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: pageSize });
    if (error) throw new Error(`Không liệt kê được người dùng: ${error.message}`);
    const users = data?.users ?? [];
    for (const u of users) {
      rows.push({ user_id: u.id, title: input.title, body: input.body, kind: "system", link: input.link ?? null });
    }
    if (users.length < pageSize) break;
    page += 1;
  }
  for (let i = 0; i < rows.length; i += batchSize) {
    const { error } = await client.from("notifications").insert(rows.slice(i, i + batchSize));
    if (error) throw new Error(`Không ghi được thông báo: ${error.message}`);
  }
  return { recipientCount: rows.length };
}
