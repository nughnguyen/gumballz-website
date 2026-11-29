import Link from "next/link";
import { ArrowRight, MessageCircle, Store } from "lucide-react";

export default function MyShopPage() {
  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 px-4 py-5 sm:px-6">
      <header className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--elevation-card)] sm:p-9">
        <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary-light)] px-3 py-1 text-xs font-black uppercase text-[var(--primary)]">
          <Store size={14} /> GumballZ / Bán hàng
        </p>
        <h1 className="mt-4 text-4xl font-black uppercase tracking-tight text-[var(--foreground)] sm:text-5xl">
          Gian hàng của tôi
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Quản lý gian hàng và sản phẩm bạn đăng bán trên GumballZ Hub.
        </p>
      </header>

      <section aria-label="Chưa có gian hàng" className="chocode-card flex flex-col items-center p-10 text-center sm:p-14">
        <span className="grid size-16 place-items-center rounded-2xl bg-[var(--primary-light)] text-[var(--primary)]">
          <Store size={30} />
        </span>
        <h2 className="mt-5 text-2xl font-black text-[var(--foreground)]">Chưa có gian hàng</h2>
        <p className="mt-2 max-w-md text-sm leading-6 text-[var(--muted)]">
          Tính năng gian hàng cho người bán đang được chuẩn bị. Trong lúc chờ, bạn có thể xem cửa hàng hoặc liên hệ đội ngũ để được hướng dẫn.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/store" className="neo-button">
            <Store size={17} /> Mở cửa hàng <ArrowRight size={16} />
          </Link>
          <Link href="/contact" className="neo-button-secondary">
            <MessageCircle size={17} /> Liên hệ hỗ trợ
          </Link>
        </div>
      </section>
    </main>
  );
}
