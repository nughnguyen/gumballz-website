import Link from "next/link";
import { BookOpen, MessageCircle, MessagesSquare } from "lucide-react";

export default function ForumPage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <header className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--elevation-card)] sm:p-9">
        <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-light)] px-3 py-1 text-xs font-black uppercase text-[var(--primary)]">
          <MessagesSquare size={14} /> GumballZ / Cộng đồng
        </p>
        <h1 className="mt-4 text-4xl font-black uppercase tracking-tight text-[var(--foreground)] sm:text-5xl">
          Diễn đàn
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Nơi cộng đồng GumballZ trao đổi về tool, key bản quyền, Coiz và tài khoản game.
        </p>
      </header>

      <section aria-label="Diễn đàn chưa mở" className="chocode-card flex flex-col items-center p-10 text-center sm:p-14">
        <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
          <MessagesSquare size={30} />
        </span>
        <h2 className="mt-5 text-2xl font-black text-[var(--foreground)]">Diễn đàn chưa mở</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
          Diễn đàn đang được chuẩn bị. Trong lúc chờ, bạn có thể xem tài liệu hướng dẫn hoặc liên hệ đội ngũ hỗ trợ.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/docs" className="neo-button">
            <BookOpen size={17} /> Xem tài liệu
          </Link>
          <Link href="/contact" className="neo-button-secondary">
            <MessageCircle size={17} /> Liên hệ hỗ trợ
          </Link>
        </div>
      </section>
    </main>
  );
}
