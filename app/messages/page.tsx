"use client";

import { useState } from "react";
import Link from "next/link";
import { AtSign, MessageCircle, Paperclip, Plus, Search, Send, Smile, Users, X } from "lucide-react";
import { useSession } from "../components/useSession";
import LoginGate from "../components/LoginGate";
import { useToast } from "../components/Toast";

export default function MessagesPage() {
  const { loggedIn } = useSession();
  const { toast } = useToast();
  const [draft, setDraft] = useState("");
  const [view, setView] = useState<"channel" | "admin" | "empty">("channel");
  const [adminQuery, setAdminQuery] = useState("");

  const send = () => {
    if (!draft.trim()) return;
    setDraft("");
    toast("Tính năng chat đang được chuẩn bị", { kind: "info", message: "Kênh chat cộng đồng sẽ mở trong thời gian tới." });
  };

  const showAdmin = adminQuery.trim() === "" || "gumballz admin".includes(adminQuery.trim().toLowerCase()) || "contact.gumballz@gmail.com".includes(adminQuery.trim().toLowerCase());

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <div className="flex flex-col gap-4 lg:h-[calc(100dvh-11rem)] lg:min-h-[560px] lg:flex-row">
        <aside aria-label="Danh sách kênh" className="chocode-card flex w-full shrink-0 flex-col p-4 lg:w-[380px]">
          <h1 className="text-lg font-black text-[var(--foreground)]">Tin nhắn</h1>
          <button
            type="button"
            onClick={() => setView("channel")}
            className={`mt-4 flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left ${view === "channel" ? "border-[var(--primary)] bg-[var(--primary-light)]" : "border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--primary)]"}`}
            aria-current={view === "channel" ? "true" : undefined}
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white">
              <Users size={20} />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2 text-sm font-black text-[var(--foreground)]">
                Kênh chung cộng đồng
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                  <span className="size-1.5 rounded-full bg-white" /> Live
                </span>
              </span>
              <span className="mt-0.5 block truncate text-xs text-[var(--muted)]">Trò chuyện cùng cộng đồng GumballZ</span>
            </span>
          </button>

          <div className="mt-6 flex items-center justify-between">
            <h2 className="text-xs font-black uppercase tracking-wider text-[var(--muted)]">Tin nhắn riêng</h2>
            <button
              type="button"
              onClick={() => setView("admin")}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-strong)] px-3 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)]"
            >
              <Plus size={14} /> Nhắn Admin
            </button>
          </div>
          <p className="mt-3 text-sm text-[var(--muted)]">Chưa có tin nhắn riêng nào.</p>
          <div className="mt-auto pt-6">
            <Link href="/contact" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--primary)] hover:underline">
              <MessageCircle size={16} /> Liên hệ hỗ trợ
            </Link>
          </div>
        </aside>

        {view === "admin" && (
          <section aria-label="Nhắn tin riêng cho Ban Quản Trị" className="chocode-card flex min-h-[560px] flex-1 flex-col overflow-hidden lg:min-h-0">
            <header className="flex items-center gap-3 border-b border-[var(--border-strong)] p-4">
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-black text-[var(--foreground)]">Nhắn tin riêng cho Ban Quản Trị</h2>
                <p className="truncate text-xs text-[var(--muted)]">Tìm admin theo tên hoặc email để bắt đầu trò chuyện riêng</p>
              </div>
              <button
                type="button"
                onClick={() => setView("empty")}
                aria-label="Đóng bảng nhắn Admin"
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] text-[var(--muted)] hover:bg-[var(--button-hover)] hover:text-[var(--foreground)]"
              >
                <X size={17} />
              </button>
            </header>
            <div className="p-4">
              <label className="relative block">
                <span className="sr-only">Tìm theo tên hoặc email</span>
                <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  value={adminQuery}
                  onChange={(e) => setAdminQuery(e.target.value)}
                  type="search"
                  placeholder="Tìm theo tên hoặc email…"
                  className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] pl-10 pr-3 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                />
              </label>
              {showAdmin ? (
                <div className="mt-3 flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--primary)] text-sm font-black text-white">G</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-black text-[var(--foreground)]">GumballZ Admin</span>
                    <span className="block truncate text-xs text-[var(--muted)]">contact.gumballz@gmail.com</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => toast("Nhắn riêng sắp mở", { kind: "info", message: "Tính năng nhắn riêng cho admin đang được chuẩn bị." })}
                    className="neo-button h-9 shrink-0 !px-3 !text-xs"
                  >
                    Nhắn riêng
                  </button>
                </div>
              ) : (
                <p className="mt-4 text-sm text-[var(--muted)]">Không tìm thấy admin phù hợp.</p>
              )}
            </div>
          </section>
        )}

        {view === "empty" && (
          <section aria-label="Chưa chọn cuộc trò chuyện" className="chocode-card flex min-h-[560px] flex-1 flex-col items-center justify-center gap-2 p-6 text-center lg:min-h-0">
            <span className="grid size-14 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
              <MessageCircle size={26} />
            </span>
            <p className="text-sm font-bold text-[var(--foreground)]">Chọn một cuộc trò chuyện ở cột bên trái.</p>
            <p className="max-w-sm text-xs leading-5 text-[var(--muted)]">Chọn kênh chung cộng đồng hoặc nhắn riêng cho admin để bắt đầu trò chuyện.</p>
          </section>
        )}

        {view === "channel" && (
        <section aria-label="Khung chat cộng đồng" className="chocode-card flex min-h-[560px] flex-1 flex-col overflow-hidden lg:min-h-0">
          <header className="flex items-center gap-3 border-b border-[var(--border-strong)] p-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white">
              <Users size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="flex items-center gap-2 text-sm font-black text-[var(--foreground)]">
                Kênh chung cộng đồng
                <span className="inline-flex items-center gap-1 rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-black uppercase text-white">
                  <span className="size-1.5 rounded-full bg-white" /> Live
                </span>
              </h2>
              <p className="truncate text-xs text-[var(--muted)]">Trò chuyện cùng cộng đồng GumballZ</p>
            </div>
            <button
              type="button"
              onClick={() => toast("Danh sách thành viên sắp mở", { kind: "info", message: "Chưa có thành viên nào đang trực tuyến." })}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-strong)] px-3 text-xs font-bold text-[var(--foreground)] hover:border-[var(--primary)]"
            >
              <Users size={15} /> Xem thành viên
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
                icon={MessageCircle}
                title="Đăng nhập để chat"
                description="Tham gia kênh chung, nhắn riêng với Admin và cộng đồng GumballZ."
                next="/messages"
              />
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Đính kèm"
                  onClick={() => toast("Đính kèm sắp mở", { kind: "info", message: "Tính năng đính kèm đang được chuẩn bị." })}
                  className="grid size-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
                >
                  <Paperclip size={18} />
                </button>
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") send(); }}
                  type="text"
                  placeholder="Nhắn tin…"
                  aria-label="Nhắn tin"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 text-sm text-[var(--foreground)] outline-none placeholder:text-[var(--muted)] focus:border-[var(--primary)]"
                />
                <button
                  type="button"
                  aria-label="Nhắc đến ai đó"
                  onClick={() => toast("Nhắc đến sắp mở", { kind: "info", message: "Tính năng nhắc đến đang được chuẩn bị." })}
                  className="grid size-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
                >
                  <AtSign size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Biểu cảm"
                  onClick={() => toast("Biểu cảm sắp mở", { kind: "info", message: "Tính năng biểu cảm đang được chuẩn bị." })}
                  className="grid size-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
                >
                  <Smile size={18} />
                </button>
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
        </section>
        )}
      </div>
    </main>
  );
}
