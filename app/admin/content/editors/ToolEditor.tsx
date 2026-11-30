// Editor quản lý tool cho /admin/content — controlled component.
// GIỚI HẠN: descriptionHtml KHÔNG sửa trong form (chỉ hiện độ dài), giữ nguyên
// khi lưu; các trường khác sửa trực tiếp.
"use client";

import type { CmsTool } from "@/app/lib/cms";
import { TOOL_CATEGORY_LABELS, toolCategoryLabel } from "@/app/lib/catalog/tools";

const field = "neo-field mt-1 w-full";
const label = "text-sm font-bold";

function newId(): string {
  return `tool-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function ToolEditor({
  value,
  onChange,
}: {
  value: CmsTool[];
  onChange: (v: CmsTool[]) => void;
}) {
  // Category: các category đang có trong dữ liệu + toàn bộ key trong bảng label.
  const categories = Array.from(
    new Set([...Object.keys(TOOL_CATEGORY_LABELS), ...value.map((t) => t.category).filter((c): c is string => Boolean(c))]),
  );

  function update(index: number, patch: Partial<CmsTool>) {
    onChange(value.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function add() {
    onChange([
      ...value,
      {
        id: newId(),
        name: "Tool mới",
        nameEn: "",
        category: "other",
        descriptionHtml: "",
        excerpt: "",
        downloadUrl: "",
        fileType: null,
        fileSize: null,
        safety: null,
        icon: "Globe",
        createdAt: Date.now(),
        hidden: false,
      },
    ]);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">{value.length} tool</p>
        <button type="button" onClick={add} className="neo-button min-h-10 px-4 py-2 text-sm">
          + Thêm tool
        </button>
      </div>
      <p className="text-xs font-semibold text-[var(--muted)]">
        Mô tả HTML đầy đủ không sửa trong form — chỉ hiện độ dài, giữ nguyên khi lưu.
      </p>
      {value.length === 0 && (
        <p className="neo-callout text-sm font-bold">Chưa có tool nào. Trang công khai sẽ hiện trạng thái trống.</p>
      )}
      {value.map((t, i) => (
        <section key={t.id} className="neo-card space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="min-w-0 flex-1 truncate text-base font-black">
              {i + 1}. {t.name || "(chưa đặt tên)"}
            </h3>
            <button type="button" onClick={() => remove(i)} className="neo-button-danger min-h-9 shrink-0 px-3 py-1 text-sm">
              Xoá
            </button>
          </div>
          <p className="text-xs font-semibold text-[var(--muted)]">
            ID: {t.id} · Mô tả HTML: {(t.descriptionHtml || "").length.toLocaleString("vi-VN")} ký tự (giữ nguyên
            khi lưu)
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>
              Tên
              <input value={t.name} onChange={(e) => update(i, { name: e.target.value })} className={field} />
            </label>
            <label className={label}>
              Tên tiếng Anh
              <input value={t.nameEn} onChange={(e) => update(i, { nameEn: e.target.value })} className={field} />
            </label>
            <label className={label}>
              Danh mục
              <select
                value={t.category ?? ""}
                onChange={(e) => update(i, { category: e.target.value || null })}
                className={field}
              >
                <option value="">— Không phân loại —</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {toolCategoryLabel(c)} ({c})
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              Icon (tên icon)
              <input value={t.icon} onChange={(e) => update(i, { icon: e.target.value })} placeholder="Globe" className={field} />
            </label>
          </div>
          <label className={label}>
            Mô tả ngắn
            <textarea
              value={t.excerpt}
              onChange={(e) => update(i, { excerpt: e.target.value })}
              rows={2}
              className={field}
            />
          </label>
          <label className={label}>
            Link tải về
            <input value={t.downloadUrl} onChange={(e) => update(i, { downloadUrl: e.target.value })} placeholder="https://…" className={field} />
          </label>
          <label className="flex cursor-pointer items-center gap-3 text-sm font-bold">
            <input
              type="checkbox"
              checked={t.hidden === true}
              onChange={(e) => update(i, { hidden: e.target.checked })}
              className="size-5 accent-[var(--primary)]"
            />
            Ẩn khỏi trang công khai
          </label>
        </section>
      ))}
    </div>
  );
}
