"use client";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Copy, Download, ShoppingBag, X } from "lucide-react";
import { t, useLang } from "./language";

export type DeliveredAccount = { username: string; password: string };

type Props = {
  open: boolean;
  onClose: () => void;
  /** Mã đơn GZ... (nếu có). */
  orderCode?: string;
  /** Số tiền đã trả (VND). */
  amount?: number;
  /** Acc đã giao (1 hoặc nhiều). */
  deliveries?: DeliveredAccount[] | null;
  /** Đơn giao thủ công: đang chờ admin chuẩn bị acc. */
  pendingManual?: boolean;
  /** Nút tải: vd tải file .txt acc cộng đồng, hoặc file sản phẩm. */
  download?: { label: string; onDownload: () => void } | null;
  /** Link "Xem đơn hàng đã đặt" — mặc định /orders. */
  ordersHref?: string;
};

/** Hộp thoại hiện sau khi mua xong: nút Tải ngay (nếu có), Xem đơn hàng đã
 *  đặt, Ở lại mua tiếp để đóng. Dùng chung cho mua acc game và mua sản phẩm. */
export default function PurchaseSuccessDialog({ open, onClose, orderCode, amount, deliveries, pendingManual, download, ordersHref = "/orders" }: Props) {
  const lang = useLang();
  const [copied, setCopied] = useState("");
  if (!open) return null;
  const money = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
  async function copy(text: string, key: string) {
    try { await navigator.clipboard.writeText(text); setCopied(key); window.setTimeout(() => setCopied(""), 1500); } catch { /* clipboard không khả dụng */ }
  }
  const list = deliveries || [];
  return <div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-black/55 p-4" role="dialog" aria-modal="true" aria-labelledby="purchase-success-title">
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

      {list.length > 0 && (
        <div className="mt-4 rounded-2xl border border-[var(--border-strong)] bg-[var(--background)] p-4 text-left">
          <h3 className="font-bold text-[var(--primary)]">{t(lang, "purchase.deliveredAccounts")} <span className="ml-1 rounded-full bg-[var(--primary-light)] px-2 py-0.5 text-xs">{list.length}</span></h3>
          <div className="mt-3 grid gap-2">
            {list.map((account, index) => (
              <article key={`${account.username}-${index}`} className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[var(--primary)]">Acc {index + 1}</p>
                  <button type="button" onClick={() => void copy(`TK: ${account.username}\nMK: ${account.password}`, `${index}-all`)} className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--muted)] hover:text-[var(--primary)]">
                    <Copy size={13} /> {copied === `${index}-all` ? t(lang, "purchase.copied") : t(lang, "purchase.copyAccount")}
                  </button>
                </div>
                <p className="text-sm"><b className="w-8 inline-block text-xs">TK</b> <code className="break-all rounded-lg bg-[var(--secondary)] px-2 py-1 text-xs">{account.username}</code></p>
                <p className="mt-2 text-sm"><b className="w-8 inline-block text-xs">MK</b> <code className="break-all rounded-lg bg-[var(--secondary)] px-2 py-1 text-xs">{account.password}</code></p>
              </article>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 grid gap-2">
        {download && <button type="button" onClick={download.onDownload} className="neo-button w-full"><Download size={16} /> {download.label}</button>}
        <Link href={ordersHref} className="neo-button w-full"><ShoppingBag size={16} /> {t(lang, "purchase.goOrders")}</Link>
        <button type="button" onClick={onClose} className="neo-button-secondary w-full"><X size={16} /> {t(lang, "purchase.continueShopping")}</button>
      </div>
    </section>
  </div>;
}
