"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { useSession } from "./useSession";

// Modal chào mừng kiểu Chocode: hiện sau ~3 phút duyệt site, 1 lần/phiên,
// chỉ khi chưa đăng nhập. Nội dung theo đúng mẫu Chocode, đổi tên thương hiệu.
export default function WelcomeModal() {
  const { loggedIn } = useSession();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (loggedIn) return;
    let dismissed = false;
    try { dismissed = sessionStorage.getItem("gz-welcome-modal-shown") === "1"; } catch { /* ignore */ }
    if (dismissed) return;
    const timer = window.setTimeout(() => setShow(true), 180000);
    return () => window.clearTimeout(timer);
  }, [loggedIn]);

  function dismiss() {
    setShow(false);
    try { sessionStorage.setItem("gz-welcome-modal-shown", "1"); } catch { /* ignore */ }
  }

  if (!show) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label="Thông báo" className="fixed inset-0 z-[96] flex items-center justify-center p-4">
      <button type="button" aria-label="Đóng" onClick={dismiss} className="absolute inset-0 bg-black/30" />
      <div className="pop-in relative w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 text-center shadow-[0_20px_25px_-5px_rgba(0,0,0,.1),0_8px_10px_-6px_rgba(0,0,0,.1)]">
        <button type="button" aria-label="Đóng lại" onClick={dismiss} className="absolute right-3 top-3 grid size-8 place-items-center rounded-lg text-[var(--muted)] transition hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]">
          <X size={17} />
        </button>
        <p className="text-lg font-black leading-7 text-[var(--foreground)]">🎉 CHÀO MỪNG BẠN ĐẾN VỚI GUMBALLZ</p>
        <p className="mt-3 text-sm leading-6 text-[var(--foreground)]/80">
          Chợ Code &amp; Dịch Vụ Số — Nơi kết nối người bán và người mua Source Code, Tool, API, Key &amp; Tài khoản chất lượng cao!
        </p>
        <ul className="mt-4 space-y-2 text-left text-sm leading-6 text-[var(--foreground)]/80">
          <li>💡 <b className="text-[var(--foreground)]">Dành cho người bán:</b> Đăng sản phẩm miễn phí, nhận tiền nhanh qua GumballZPay — chỉ 3% phí giao dịch (tối thiểu 500đ).</li>
          <li>🎁 <b className="text-[var(--foreground)]">Đăng nhập ngay để nhận thưởng:</b> 50.000 Coiz miễn phí cho thành viên mới!</li>
          <li>🔑 <b className="text-[var(--foreground)]">Hệ thống GumballZPay an toàn</b> — giao dịch minh bạch, bảo mật tuyệt đối.</li>
        </ul>
        <div className="mt-6 flex flex-col gap-2">
          <Link href="/store" onClick={dismiss} className="chocode-btn w-full justify-center">🚀 Bắt đầu khám phá</Link>
          <Link href="/register" onClick={dismiss} className="chocode-btn-secondary w-full justify-center">Đăng ký tài khoản</Link>
          <button type="button" onClick={dismiss} className="py-1 text-sm font-bold text-[var(--muted)] transition hover:text-[var(--foreground)]">Đóng lại</button>
        </div>
      </div>
    </div>
  );
}
