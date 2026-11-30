// Editor quản lý mục tài liệu cho /admin/content — controlled component.
// Chỉ quản lý MỤC/nhóm trên trang hub /docs, KHÔNG sửa từng endpoint trong
// 1.268 endpoint (public/data/rent-api-endpoints.json không đụng).
// Lưu ý: id "api" / "mc" / "roblox" giữ giao diện thẻ riêng của từng mục;
// id khác hiện thẻ chung (tiêu đề + mô tả + nút mở link).
"use client";

import type { CmsDocSection } from "@/app/lib/cms";

const field = "neo-field mt-1 w-full";
const label = "text-sm font-bold";

function newId(): string {
  return `docs-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function DocsEditor({
  value,
  onChange,
}: {
  value: CmsDocSection[];
  onChange: (v: CmsDocSection[]) => void;
}) {
  function update(index: number, patch: Partial<CmsDocSection>) {
    onChange(value.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  function move(index: number, dir: -1 | 1) {
    const next = [...value];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    onChange(next);
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function add() {
    onChange([
      ...value,
      { id: newId(), title: "Mục mới", description: "", href: "/docs/api", icon: "BookOpen", visible: true },
    ]);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">{value.length} mục tài liệu</p>
        <button type="button" onClick={add} className="neo-button min-h-10 px-4 py-2 text-sm">
          + Thêm mục
        </button>
      </div>
      <p className="text-xs font-semibold text-[var(--muted)]">
        Chỉ quản lý mục/nhóm trên trang hub /docs — không sửa được từng endpoint trong 1.268 endpoint của Tài
        liệu API. ID &ldquo;api&rdquo;, &ldquo;mc&rdquo;, &ldquo;roblox&rdquo; giữ giao diện thẻ riêng; ID khác hiện
        thẻ chung.
      </p>
      {value.length === 0 && (
        <p className="neo-callout text-sm font-bold">Chưa có mục nào. Trang công khai sẽ hiện trạng thái trống.</p>
      )}
      {value.map((s, i) => (
        <section key={`${s.id}-${i}`} className="neo-card space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="min-w-0 flex-1 truncate text-base font-black">
              {i + 1}. {s.title || "(chưa đặt tên)"}
            </h3>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Lên trên">↑</button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Xuống dưới">↓</button>
              <button type="button" onClick={() => remove(i)} className="neo-button-danger min-h-9 px-3 py-1 text-sm">Xoá</button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>
              ID
              <input value={s.id} onChange={(e) => update(i, { id: e.target.value })} className={field} />
            </label>
            <label className={label}>
              Icon (tên icon)
              <input value={s.icon ?? ""} onChange={(e) => update(i, { icon: e.target.value })} placeholder="BookOpen" className={field} />
            </label>
            <label className={label}>
              Tiêu đề
              <input value={s.title} onChange={(e) => update(i, { title: e.target.value })} className={field} />
            </label>
            <label className={label}>
              Link
              <input value={s.href} onChange={(e) => update(i, { href: e.target.value })} placeholder="/docs/api" className={field} />
            </label>
          </div>
          <label className={label}>
            Mô tả
            <textarea value={s.description} onChange={(e) => update(i, { description: e.target.value })} rows={2} className={field} />
          </label>
          <label className="flex cursor-pointer items-center gap-3 text-sm font-bold">
            <input
              type="checkbox"
              checked={s.visible}
              onChange={(e) => update(i, { visible: e.target.checked })}
              className="size-5 accent-[var(--primary)]"
            />
            Hiển thị trên trang công khai
          </label>
        </section>
      ))}
    </div>
  );
}
