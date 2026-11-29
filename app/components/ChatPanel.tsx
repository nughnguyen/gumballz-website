"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Maximize2, MessageCircle, Send, Users, X } from "lucide-react";
import { useSession } from "./useSession";
import LoginGate from "./LoginGate";
import { useToast } from "./Toast";

/**
 * Bảng chat cộng đồng nổi ở góc phải dưới — bấm nút chat thì mở bảng này,
 * không nhảy sang trang mới. Nội dung là kênh chung cộng đồng giống trang
 * /messages (header + Live, trạng thái trống, gate đăng nhập hoặc ô soạn).
 */
export default function ChatPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { loggedIn } = useSession();
  const { toast } = useToast();
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const send = () => {
    if (!draft.trim()) return;
    setDraft("");
    toast("Tính năng chat đang được chuẩn bị", { kind: "info", message: "Kênh chat cộng đồng sẽ mở trong thời gian tới." });
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Chat cộng đồng"
      className="pop-in fixed bottom-36 right-5 z-[60] flex h-[520px] max-h-[calc(100dvh-11rem)] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-popover)]"
    >
      <header className="flex items-center gap-3 border-b border-[var(--border-strong)] p-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white">
          <Users size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-sm font-black text-[var(--foreground)]">
            Kênh chung cộng đồng
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-black uppercase text-white">
              <span className="size-1.5 rounded-full bg-white" /> Live
            </span>
          </h2>
          <p className="truncate text-xs text-[var(--muted)]">Trò chuyện cùng cộng đồng GumballZ</p>
        </div>
        <Link
          href="/messages"
          aria-label="Mở trang chat đầy đủ"
          title="Mở trang chat đầy đủ"
          className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] text-[var(--muted)] hover:bg-[var(--button-hover)] hover:text-[var(--foreground)]"
        >
          <Maximize2 size={16} />
        </Link>
        <button
          type="button"
          onClick={onClose}
          aria-label="Đóng chat cộng đồng"
          className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] text-[var(--muted)] hover:bg-[var(--button-hover)] hover:text-[var(--foreground)]"
        >
          <X size={17} />
        </button>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
          <MessageCircle size={26} />
        </span>
        <p className="text-sm font-bold text-[var(--foreground)]">Chưa có tin nhắn nào trong kênh chung.</p>
        <p className="max-w-sm text-xs leading-5 text-[var(--muted)]">
          Hãy là người đầu tiên chào cộng đồng GumballZ. Tin nhắn lịch sự, không spam, không chia sẻ thông tin nhạy cảm.
        </p>
      </div>

      <footer className="border-t border-[var(--border-strong)] p-3">
        {!loggedIn ? (
          <LoginGate
            variant="inline"
            stacked
            icon={MessageCircle}
            title="Đăng nhập để chat"
            description="Tham gia kênh chung, nhắn riêng với Admin và cộng đồng GumballZ."
            next="/messages"
          />
        ) : (
          <div className="flex items-center gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") send();
              }}
              type="text"
              placeholder="Nhắn tin…"
              aria-label="Nhắn tin"
              className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
            />
            <button
              type="button"
              onClick={send}
              disabled={!draft.trim()}
              aria-label="Gửi tin nhắn"
              className="neo-button h-11 w-11 shrink-0 justify-center !px-0 disabled:opacity-40"
            >
              <Send size={17} />
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
