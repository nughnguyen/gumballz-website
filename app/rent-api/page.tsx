import Link from "next/link";
import { ArrowRight, BookOpen, MessageCircle, Plug, Store } from "lucide-react";

export default function RentApiPage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <header className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--elevation-card)] sm:p-9">
        <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-light)] px-3 py-1 text-xs font-black uppercase text-[var(--primary)]">
          <Plug size={14} /> GumballZ / Thuê API
        </p>
        <h1 className="mt-4 text-4xl font-black uppercase tracking-tight text-[var(--foreground)] sm:text-5xl">
          Thuê API
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          GumballZ Hub hiện chưa cho thuê API theo tháng. Cửa hàng hiện bán công cụ số, key bản quyền, Coiz và tài khoản game.
        </p>
      </header>

      <section aria-label="Chưa có gói thuê API" className="chocode-card flex flex-col items-center p-10 text-center sm:p-14">
        <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
          <Plug size={30} />
        </span>
        <h2 className="mt-5 text-2xl font-black text-[var(--foreground)]">Chưa có gói thuê API</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
          Khi có gói thuê API, chúng sẽ xuất hiện tại đây kèm bảng giá và tài liệu sử dụng. Trong lúc chờ, bạn có thể xem sản phẩm số và tài liệu hướng dẫn có sẵn.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/store" className="neo-button">
            <Store size={17} /> Mở cửa hàng <ArrowRight size={16} />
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
