"use client";

import Link from "next/link";
import { LogIn } from "lucide-react";
import { useSession } from "./useSession";

// Shown only when logged out (session logic untouched — same hook as the shell).
export default function LoginStrip() {
  const { loggedIn } = useSession();
  if (loggedIn) return null;
  return (
    <section className="flex flex-col items-start justify-between gap-3 rounded-2xl bg-[var(--surface)] p-4 shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)] sm:flex-row sm:items-center sm:px-6">
      <p className="text-sm font-bold text-[var(--foreground)]">Đăng nhập để đặt đơn, nạp ví và theo dõi đơn hàng của bạn tại GumballZ Hub.</p>
      <Link href="/login" className="chocode-btn shrink-0 !py-2.5 text-sm"><LogIn size={16} /> Đăng nhập</Link>
    </section>
  );
}
