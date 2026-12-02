"use client";
import Link from "next/link";
import { CheckCircle2, Download, ShoppingBag, X } from "lucide-react";
import { t, useLang } from "./language";
import Portal from "./Portal";

export type DeliveredAccount = { username: string; password: string };

type Props = {
  open: boolean;
  onClose: () => void;
  /** Mã đơn GZ... (nếu có). */
  orderCode?: string;
  /** Số tiền đã trả (VND). */
  amount?: number;
  /** Đơn giao thủ công: đang chờ admin chuẩn bị acc. */
  pendingManual?: boolean;
  /** Nút tải: vd tải file .txt acc cộng đồng, hoặc file sản phẩm. */
  download?: { label: string; onDownload: () => void } | null;
  /** Link "Về trang đã mua" — mặc định /history. */
  historyHref?: string;
};

/** Hộp thoại hiện sau khi mua xong: nút Tải ngay (nếu có), Về trang đã mua,
 *  Tiếp tục mua sắm để đóng. Acc đã giao KHÔNG liệt kê ở đây — xem ở trang
 *  Đã mua (/history). Dùng chung cho mọi sản phẩm: acc game, acc ngoài,
 *  sản phẩm, key. */
export default function PurchaseSuccessDialog({ open, onClose, orderCode, amount, pendingManual, download, historyHref = "/history" }: Props) {
  const lang = useLang();
  if (!open) return null;
  const money = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
  return <Portal><div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-black/55 p-4" role="dialog" aria-modal="true" aria-labelledby="purchase-success-title">
    <section className="my-5 w-full max-w-lg rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 text-center shadow-xl sm:p-6">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-[var(--success-bg)] text-[var(--success)]"><CheckCircle2 size={34} /></span>
      <h2 id="purchase-success-title" className="mt-4 text-2xl font-black text-[var(--primary)]">{t(lang, "purchase.successTitle")}</h2>
      <p className="mt-2 text-sm font-semibold text-[var(--muted)]">
        {orderCode ? <><span className="font-bold text-[var(--foreground)]">{t(lang, "purchase.orderCode")}: </span><span className="font-mono">{orderCode}</span></> : null}
        {orderCode && typeof amount === "number" ? " · " : null}
        {typeof amount === "number" ? <span className="font-bold text-[var(--foreground)]">{money(amount)}</span> : null}
      </p>

      {pendingManual && (
        <p className="mt-4 rounded-xl bg-[var(--warning-bg)] p-3 text-left text-sm font-semibold leading-6 text-[var(--warning)]">{t(lang, "purchase.waitingAdmin")}</p>
      )}

      <div className="mt-5 grid gap-2">
        {download && <button type="button" onClick={download.onDownload} className="neo-button w-full"><Download size={16} /> {download.label}</button>}
        <Link href={historyHref} className="neo-button w-full"><ShoppingBag size={16} /> {t(lang, "purchase.goHistory")}</Link>
        <button type="button" onClick={onClose} className="neo-button-secondary w-full"><X size={16} /> {t(lang, "purchase.continueShopping")}</button>
      </div>
    </section>
  </div></Portal>;
}
