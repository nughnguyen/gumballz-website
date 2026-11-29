"use client";

import Link from "next/link";
import { LogIn, MessageCircle, MessageSquare } from "lucide-react";
import { useSession } from "../components/useSession";

export default function MessagesPage() {
  const { loggedIn } = useSession();

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <header className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--elevation-card)] sm:p-9">
        <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-light)] px-3 py-1 text-xs font-black uppercase text-[var(--primary)]">
          <MessageSquare size={14} /> GumballZ / Cộng đồng
        </p>
        <h1 className="mt-4 text-4xl font-black uppercase tracking-tight text-[var(--foreground)] sm:text-5xl">
          Tin nhắn
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Tin nhắn trao đổi với đội ngũ hỗ trợ và các cuộc trò chuyện của bạn.
        </p>
      </header>

      {!loggedIn ? (
        <section aria-label="Cần đăng nhập" className="chocode-card flex flex-col items-center p-10 text-center sm:p-14">
          <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
            <LogIn size={30} />
          </span>
          <h2 className="mt-5 text-2xl font-black text-[var(--foreground)]">Đăng nhập để xem tin nhắn</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
            Đăng nhập vào tài khoản GumballZ Hub để xem các cuộc trò chuyện của bạn.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/login?next=/messages" className="neo-button">
              <LogIn size={17} /> Đăng nhập
            </Link>
            <Link href="/contact" className="neo-button-secondary">
              <MessageCircle size={17} /> Liên hệ hỗ trợ
            </Link>
          </div>
        </section>
      ) : (
        <section aria-label="Chưa có tin nhắn" className="chocode-card flex flex-col items-center p-10 text-center sm:p-14">
          <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
            <MessageSquare size={30} />
          </span>
          <h2 className="mt-5 text-2xl font-black text-[var(--foreground)]">Chưa có tin nhắn</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
            Bạn chưa có cuộc trò chuyện nào. Tin nhắn hỗ trợ sẽ xuất hiện tại đây khi có.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/contact" className="neo-button">
              <MessageCircle size={17} /> Liên hệ hỗ trợ
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}
