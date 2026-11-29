"use client";

import { useState } from "react";
import Link from "next/link";
import { Bot, LogIn, MessageSquarePlus, PanelLeft, Send, Trash2 } from "lucide-react";
import { useSession } from "../components/useSession";
import { useToast } from "../components/Toast";

const SUGGESTIONS = [
  "Mua tool như thế nào?",
  "Key của tôi còn hạn không?",
  "Nạp Coiz bằng cách nào?",
  "Tài khoản game có những loại nào?",
  "Kiểm tra đơn hàng ở đâu?",
  "Liên hệ hỗ trợ",
];

export default function AssistantPage() {
  const { loggedIn } = useSession();
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [showHistory, setShowHistory] = useState(false);

  const send = () => {
    if (!loggedIn || !input.trim()) return;
    setInput("");
    toast("Trợ lý AI sắp ra mắt", { kind: "info", message: "Trợ lý AI đang được chuẩn bị để trả lời câu hỏi của bạn." });
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <section aria-label="Trợ lý AI GumballZ" className="chocode-card flex h-[calc(100dvh-11rem)] min-h-[560px] flex-col overflow-hidden">
        <header className="flex items-center gap-2 border-b border-[var(--border-strong)] p-3 sm:p-4">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            aria-label="Hiện danh sách trò chuyện"
            aria-pressed={showHistory}
            className="grid size-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
          >
            <PanelLeft size={19} />
          </button>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white">
            <Bot size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-black text-[var(--foreground)] sm:text-base">Trợ lý AI GumballZ</h1>
            <p className="truncate text-xs text-[var(--muted)]">Hỏi về tool, key, Coiz và đơn hàng</p>
          </div>
          <button
            type="button"
            onClick={() => setInput("")}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)]"
          >
            <Trash2 size={14} /> Xóa chat
          </button>
        </header>

        <div className="flex min-h-0 flex-1">
          {showHistory && (
            <aside aria-label="Danh sách trò chuyện" className="flex w-64 shrink-0 flex-col border-r border-[var(--border-strong)] p-3">
              <button
                type="button"
                onClick={() => { setInput(""); toast("Đoạn chat mới", { kind: "info", message: "Trợ lý AI sắp ra mắt." }); }}
                className="neo-button h-10 justify-center !text-xs"
              >
                <MessageSquarePlus size={16} /> Đoạn chat mới
              </button>
              <p className="mt-4 text-sm text-[var(--muted)]">Chưa có cuộc trò chuyện nào.</p>
            </aside>
          )}

          <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="grid size-20 place-items-center rounded-3xl bg-[var(--primary)] text-white shadow-[var(--elevation-card)]">
              <Bot size={40} />
            </span>
            <h2 className="text-xl font-black text-[var(--foreground)]">Xin chào! Mình là trợ lý GumballZ.</h2>
            <p className="max-w-md text-sm leading-6 text-[var(--muted)]">
              Hỏi mình về cách mua tool, kiểm tra key, nạp Coiz hay theo dõi đơn hàng — hoặc chọn một gợi ý bên dưới.
            </p>
            <div className="mt-2 flex max-w-2xl flex-wrap justify-center gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setInput(s)}
                  className="rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>

        <footer className="border-t border-[var(--border-strong)] p-3 sm:p-4">
          {!loggedIn ? (
            <div className="flex flex-col items-center gap-2">
              <div className="flex w-full items-center gap-2 opacity-60">
                <input
                  type="text"
                  disabled
                  value={input}
                  placeholder="Đăng nhập để trò chuyện với trợ lý AI…"
                  aria-label="Nhập câu hỏi (cần đăng nhập)"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 text-sm outline-none"
                />
                <span className="neo-button h-11 w-11 shrink-0 justify-center !px-0 opacity-60">
                  <Send size={17} />
                </span>
              </div>
              <Link href="/login?next=/assistant" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--primary)] hover:underline">
                <LogIn size={16} /> Đăng nhập để trò chuyện
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") send(); }}
                type="text"
                placeholder="Hỏi trợ lý AI…"
                aria-label="Hỏi trợ lý AI"
                className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
              />
              <button
                type="button"
                onClick={send}
                disabled={!input.trim()}
                aria-label="Gửi câu hỏi"
                className="neo-button h-11 w-11 shrink-0 justify-center !px-0 disabled:opacity-40"
              >
                <Send size={17} />
              </button>
            </div>
          )}
        </footer>
      </section>
    </main>
  );
}
