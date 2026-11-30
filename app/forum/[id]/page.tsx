import Link from "next/link";
import { BookOpen, MessageCircle, MessagesSquare } from "lucide-react";
import { T } from "@/app/components/language";

export default function ForumPostPage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <section aria-label="Bài viết chưa có" className="chocode-card flex flex-col items-center p-10 text-center sm:p-14">
        <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
          <MessagesSquare size={30} />
        </span>
        <h1 className="mt-5 text-2xl font-black text-[var(--foreground)]"><T k="forum.postMissing" /></h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
          <T k="forum.postMissingDesc" />
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/forum" className="neo-button">
            <MessagesSquare size={17} /> <T k="forum.backToForum" />
          </Link>
          <Link href="/docs" className="neo-button-secondary">
            <BookOpen size={17} /> <T k="forum.viewDocs" />
          </Link>
          <Link href="/contact" className="neo-button-secondary">
            <MessageCircle size={17} /> <T k="forum.contactSupport" />
          </Link>
        </div>
      </section>
    </main>
  );
}
