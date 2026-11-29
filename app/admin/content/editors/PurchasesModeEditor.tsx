"use client";

import type { CmsPurchasesMode } from "../useCms";

const MODES: { value: CmsPurchasesMode["mode"]; title: string; desc: string }[] = [
  {
    value: "list",
    title: "Danh sách đã mua",
    desc: "Tab mặc định là danh sách sản phẩm/key/tài khoản đã mua của tài khoản đang đăng nhập.",
  },
  {
    value: "lookup",
    title: "Tra cứu đơn hàng",
    desc: "Tab mặc định là tra cứu đơn hàng (nhập mã đơn / email để xem trạng thái).",
  },
  {
    value: "transaction",
    title: "Mã giao dịch",
    desc: "Tab mặc định là tra cứu theo mã giao dịch thanh toán.",
  },
];

export default function PurchasesModeEditor({ value, onChange }: { value: CmsPurchasesMode; onChange: (v: CmsPurchasesMode) => void }) {
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-[var(--muted)]">
        Chỉ đổi <b>tab mặc định</b> khi mở trang Đã mua (/history). Cả hai tab vẫn giữ nguyên — người dùng vẫn bấm chuyển tab được như thường.
      </p>
      {MODES.map((m) => (
        <label
          key={m.value}
          className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
            value.mode === m.value ? "border-[var(--primary)] bg-[var(--primary)]/5" : "border-[var(--border-strong)]"
          }`}
        >
          <input
            type="radio"
            name="purchases-mode"
            value={m.value}
            checked={value.mode === m.value}
            onChange={() => onChange({ mode: m.value })}
            className="mt-1 size-5 shrink-0 accent-[var(--primary)]"
          />
          <span>
            <span className="block text-sm font-black">{m.title}</span>
            <span className="mt-0.5 block text-sm font-semibold text-[var(--muted)]">{m.desc}</span>
          </span>
        </label>
      ))}
    </div>
  );
}
