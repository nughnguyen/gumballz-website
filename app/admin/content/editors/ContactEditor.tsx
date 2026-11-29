"use client";

import type { CmsContactValue } from "../useCms";

const field = "neo-field mt-1 w-full";
const labelCls = "block text-sm font-bold";

function isEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

function isUrl(v: string) {
  return v.trim() === "" || /^https?:\/\/.+/.test(v.trim());
}

export default function ContactEditor({ value, onChange }: { value: CmsContactValue; onChange: (v: CmsContactValue) => void }) {
  const emailBad = value.email.trim() !== "" && !isEmail(value.email);
  const discordBad = !isUrl(value.discordUrl);
  const telegramBad = !isUrl(value.telegramUrl);
  const zaloBad = !isUrl(value.zaloUrl);

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-[var(--muted)]">
        Kênh liên hệ hiển thị trên mọi trang công khai. Để trống link nghĩa là chưa đặt — web sẽ dùng link trong biến môi trường nếu có.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelCls}>
          Email hỗ trợ
          <input
            type="email"
            value={value.email}
            onChange={(e) => onChange({ ...value, email: e.target.value })}
            placeholder="contact.gumballz@gmail.com"
            className={field}
          />
          {emailBad && <span className="mt-1 block text-xs font-bold text-[var(--danger)]">Email chưa đúng định dạng.</span>}
        </label>
        <label className={labelCls}>
          Link Discord
          <input
            type="url"
            value={value.discordUrl}
            onChange={(e) => onChange({ ...value, discordUrl: e.target.value })}
            placeholder="https://discord.gg/…"
            className={field}
          />
          {discordBad && <span className="mt-1 block text-xs font-bold text-[var(--danger)]">Link phải bắt đầu bằng http:// hoặc https://.</span>}
        </label>
        <label className={labelCls}>
          Link Telegram
          <input
            type="url"
            value={value.telegramUrl}
            onChange={(e) => onChange({ ...value, telegramUrl: e.target.value })}
            placeholder="https://t.me/…"
            className={field}
          />
          {telegramBad && <span className="mt-1 block text-xs font-bold text-[var(--danger)]">Link phải bắt đầu bằng http:// hoặc https://.</span>}
        </label>
        <label className={labelCls}>
          Link Zalo
          <input
            type="url"
            value={value.zaloUrl}
            onChange={(e) => onChange({ ...value, zaloUrl: e.target.value })}
            placeholder="https://zalo.me/…"
            className={field}
          />
          {zaloBad && <span className="mt-1 block text-xs font-bold text-[var(--danger)]">Link phải bắt đầu bằng http:// hoặc https://.</span>}
        </label>
      </div>
      <p className="text-xs font-semibold text-[var(--muted)]">
        Lưu ý: 4 kênh này cũng có trong trang Cài đặt (/admin/settings) và dùng chung key CMS (support_email, discord_url, telegram_url, zalo_url) —
        sửa ở đâu cũng là một giá trị.
      </p>
    </div>
  );
}
