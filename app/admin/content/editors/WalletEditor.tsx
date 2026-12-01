"use client";

import type { CmsWallet } from "../useCms";

const money = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)}₫`;

export default function WalletEditor({ value, onChange }: { value: CmsWallet; onChange: (v: CmsWallet) => void }) {
  const min = Number.isSafeInteger(value.minWithdraw) ? value.minWithdraw : 50000;
  const pct = typeof value.withdrawFeePercent === "number" && Number.isFinite(value.withdrawFeePercent) ? value.withdrawFeePercent : 10;
  const fee = Math.round((100000 * pct) / 100);
  return (
    <div className="space-y-5">
      <p className="text-sm font-semibold text-[var(--muted)]">
        Áp cho form rút tiền ở trang Ví (/account): số tiền rút tối thiểu và phần trăm phí rút. Form đọc qua API CMS công khai, chưa đặt thì dùng mặc định 50.000₫ / 10%.
      </p>
      <div>
        <label htmlFor="wallet-min-withdraw" className="block text-sm font-semibold">Số tiền rút tối thiểu (VNĐ)</label>
        <input id="wallet-min-withdraw" type="number" min={0} step={1000} value={min} onChange={(e) => onChange({ ...value, minWithdraw: Math.max(0, Math.floor(Number(e.target.value) || 0)) })} className="neo-field mt-2 max-w-xs" />
        <p className="mt-2 text-xs text-[var(--muted)]">Yêu cầu rút dưới mức này sẽ bị từ chối ngay ở form.</p>
      </div>
      <div>
        <label htmlFor="wallet-fee-percent" className="block text-sm font-semibold">Phí rút tiền (%)</label>
        <input id="wallet-fee-percent" type="number" min={0} max={100} step={0.5} value={pct} onChange={(e) => onChange({ ...value, withdrawFeePercent: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} className="neo-field mt-2 max-w-xs" />
        <p className="mt-2 text-xs text-[var(--muted)]">Ví dụ: rút 100.000₫ → phí dịch vụ {pct}% = {money(fee)}, thực nhận {money(100000 - fee)}.</p>
      </div>
    </div>
  );
}
