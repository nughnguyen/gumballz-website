"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gamepad2, Home } from "lucide-react";
import { T } from "./components/language";

// Trang lỗi 404: nền trời sao đêm (.night-sky + .fx-bg-stars + sao băng)
// như hero trang chủ, chữ 404 gradient Ocean, hiện rõ đường dẫn vừa truy cập
// (lấy bằng usePathname), 2 nút: về trang chủ (chính) / xem acc game (phụ).
export default function NotFound() {
  const pathname = usePathname();
  return (
    <main className="px-4 py-10 sm:px-6">
      <section className="night-sky fx-bg-stars relative mx-auto flex min-h-[68vh] max-w-5xl flex-col items-center justify-center overflow-hidden rounded-3xl border border-[var(--border-strong)] px-6 py-14 text-center shadow-[var(--elevation-card)] sm:px-10">
        <span aria-hidden="true" className="meteor" style={{ right: "18%", animationDelay: "0.6s" }} />
        <span aria-hidden="true" className="meteor" style={{ right: "62%", animationDelay: "2.4s" }} />
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-[#48CAE4]/20 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 size-80 rounded-full bg-[#0077B6]/20 blur-3xl" />
        <Link href="/" className="relative flex items-center gap-3">
          <Image src="/logo.png" alt="GumballZ Hub" width={48} height={48} priority className="size-12 select-none rounded-2xl bg-white/95 p-1 shadow-lg" />
          <span className="text-lg font-black tracking-tight text-[var(--foreground)]">
            GUMBALLZ <span className="text-[#0096C7] dark:text-[#90E0EF]">HUB</span>
          </span>
        </Link>
        <p className="relative mt-10 bg-[linear-gradient(120deg,#023E8A,#0077B6_45%,#00B4D8)] bg-clip-text text-[clamp(6rem,22vw,11rem)] font-black leading-none tracking-tight text-transparent dark:bg-[linear-gradient(120deg,#ADE8F4,#48CAE4_45%,#00B4D8)]">
          404
        </p>
        <h1 className="relative mt-2 text-2xl font-black tracking-tight text-[var(--foreground)] sm:text-3xl">
          <T k="chrome.notFound.title" />
        </h1>
        <p className="relative mt-3 max-w-md text-sm font-medium leading-6 text-[var(--muted)]">
          <T k="chrome.notFound.body" />
        </p>
        <p className="relative mt-5 inline-flex max-w-full items-center gap-2 truncate rounded-full border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 font-mono text-sm font-semibold text-[var(--foreground)] shadow-sm">
          <T k="chrome.notFound.pathBefore" />
          <span className="max-w-[52vw] truncate text-[#0077B6] dark:text-[#48CAE4]">{pathname}</span>
          <T k="chrome.notFound.pathAfter" />
        </p>
        <div className="relative mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/" className="neo-button h-12 px-6">
            <Home size={17} /> <T k="chrome.sidebar.home" />
          </Link>
          <Link href="/game-accounts" className="neo-button-secondary h-12 px-6">
            <Gamepad2 size={17} /> <T k="chrome.footer.viewGameAccounts" />
          </Link>
        </div>
      </section>
    </main>
  );
}
