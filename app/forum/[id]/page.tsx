import Link from "next/link";
import { BookOpen, MessageCircle, MessagesSquare } from "lucide-react";

export default function ForumPostPage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <section aria-label="Bài viết chưa có" className="chocode-card flex flex-col items-center p-10 text-center sm:p-14">
        <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
          <MessagesSquare size={30} />
        </span>
        <h1 className="mt-5 text-2xl font-black text-[var(--foreground)]">Bài viết chưa có</h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
          Bài viết này không tồn tại hoặc diễn đàn chưa mở. Trong lúc chờ, bạn có thể xem tài liệu hướng dẫn hoặc liên hệ đội ngũ hỗ trợ.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/forum" className="neo-button">
            <MessagesSquare size={17} /> Về diễn đàn
          </Link>
          <Link href="/docs" className="neo-button-secondary">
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
