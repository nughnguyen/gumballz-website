"use client";

// Tab "Thông báo hệ thống" trong /admin/content — KHÔNG phải CMS editor:
// gửi 1 lần là mọi tài khoản đều nhận được ở chuông (kind = 'system').
// Gọi /api/admin/broadcasts bằng Bearer token của admin đang đăng nhập.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/app/utils/supabaseClient";

type BroadcastItem = {
  id: string;
  title: string;
  body: string;
  link: string | null;
  recipient_count: number;
  created_at: string;
};

const field = "neo-field mt-1 w-full";
const labelCls = "block text-sm font-semibold";

async function adminFetch(path: string, init?: RequestInit) {
  const { data: sessionData } = await supabase.auth.getSession();
  const response = await fetch(path, {
    ...init,
    headers: { ...(init?.headers || {}), Authorization: `Bearer ${sessionData.session?.access_token || ""}` },
    cache: "no-store",
  });
  return response.json().catch(() => null);
}

export default function BroadcastEditor() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [link, setLink] = useState("");
  const [items, setItems] = useState<BroadcastItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const result = await adminFetch("/api/admin/broadcasts");
    if (result?.success && Array.isArray(result.items)) setItems(result.items as BroadcastItem[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function send() {
    setNote("");
    setSending(true);
    try {
      const result = await adminFetch("/api/admin/broadcasts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body, link }),
      });
      if (result?.success) {
        setNote(`Đã gửi tới ${Number(result.recipientCount) || 0} tài khoản.`);
        setTitle("");
        setBody("");
        setLink("");
        await load();
      } else {
        setNote(result?.error || "Không gửi được thông báo.");
      }
    } catch {
      setNote("Không gửi được thông báo.");
    } finally {
      setSending(false);
    }
  }

  const valid = title.trim().length > 0 && title.trim().length <= 200 && body.trim().length > 0 && body.trim().length <= 2000;

  return (
    <div className="space-y-5">
      <p className="text-sm font-semibold text-[var(--muted)]">
        Gửi 1 lần là mọi tài khoản đều nhận được ở chuông (rung + badge số chưa đọc), như thông báo đơn hàng. Dùng cho bảo trì, khuyến mãi, thông báo chung.
      </p>
      <div>
        <label htmlFor="broadcast-title" className={labelCls}>Tiêu đề</label>
        <input id="broadcast-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder="Vd: Bảo trì hệ thống tối nay" className={field} />
      </div>
      <div>
        <label htmlFor="broadcast-body" className={labelCls}>Nội dung</label>
        <textarea id="broadcast-body" value={body} onChange={(e) => setBody(e.target.value)} maxLength={2000} rows={3} placeholder="Vd: Web sẽ bảo trì từ 22h đến 23h, đơn hàng trong lúc bảo trì vẫn được xử lý sau." className={field} />
        <p className="mt-1 text-xs text-[var(--muted)]">{body.length}/2000 ký tự</p>
      </div>
      <div>
        <label htmlFor="broadcast-link" className={labelCls}>Link khi bấm vào (không bắt buộc)</label>
        <input id="broadcast-link" value={link} onChange={(e) => setLink(e.target.value)} maxLength={500} placeholder="/contact" className={field} />
        <p className="mt-1 text-xs text-[var(--muted)]">Đường dẫn nội bộ, vd /contact, /store. Để trống thì bấm vào chỉ đánh dấu đã đọc.</p>
      </div>
      {note && <p role="status" className="rounded-xl bg-background p-3 text-sm font-semibold text-foreground">{note}</p>}
      <div>
        <button type="button" onClick={() => void send()} disabled={!valid || sending} className="neo-button min-h-10 px-4 py-2 text-sm disabled:opacity-50">
          {sending ? "Đang gửi…" : "Gửi cho toàn bộ user"}
        </button>
      </div>
      <div className="space-y-3 border-t border-[var(--border-strong)] pt-4">
        <h3 className="text-base font-black">Đã gửi</h3>
        {loading ? (
          <p className="text-sm font-semibold text-[var(--muted)]">Đang tải…</p>
        ) : items.length === 0 ? (
          <p className="text-sm font-semibold text-[var(--muted)]">Chưa gửi thông báo hệ thống nào.</p>
        ) : (
          <ul className="space-y-3">
            {items.map((item) => (
              <li key={item.id} className="rounded-2xl border border-[var(--border-strong)] bg-[var(--background)] p-4">
                <p className="text-sm font-black text-[var(--foreground)]">{item.title}</p>
                <p className="mt-1 text-sm leading-6 text-[var(--muted)]">{item.body}</p>
                <p className="mt-2 text-xs tabular-nums text-[var(--muted)]">
                  {new Date(item.created_at).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                  {" · "}Đã gửi tới {item.recipient_count} tài khoản
                  {item.link ? ` · Link: ${item.link}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
