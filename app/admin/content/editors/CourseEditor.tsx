// Editor quản lý khoá học cho /admin/content — controlled component.
// GIỚI HẠN: chapters/lessons CHỈ hiển thị số lượng (read-only), không có editor
// chương/bài; khi lưu, toàn bộ chapters gốc được giữ nguyên (spread {...c}).
"use client";

import type { CmsCourse } from "@/app/lib/cms";

const field = "neo-field mt-1 w-full";
const label = "text-sm font-bold";

function newId(): string {
  return `course-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function CourseEditor({
  value,
  onChange,
}: {
  value: CmsCourse[];
  onChange: (v: CmsCourse[]) => void;
}) {
  function update(index: number, patch: Partial<CmsCourse>) {
    onChange(value.map((c, i) => (i === index ? { ...c, ...patch } : c)));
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
      {
        id: newId(),
        title: "Khoá học mới",
        sessionsCount: 0,
        estimatedDuration: "",
        requiredLevel: "Beginner",
        price: 0,
        tags: [],
        coverUrl: "",
        chapters: [],
        hidden: false,
      },
    ]);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">{value.length} khoá học</p>
        <button type="button" onClick={add} className="neo-button min-h-10 px-4 py-2 text-sm">
          + Thêm khoá học
        </button>
      </div>
      <p className="text-xs font-semibold text-[var(--muted)]">
        Chương/bài học chỉ hiển thị số lượng — sửa nội dung chương/bài chưa hỗ trợ, dữ liệu gốc được giữ
        nguyên khi lưu.
      </p>
      {value.length === 0 && (
        <p className="neo-callout text-sm font-bold">Chưa có khoá học nào. Trang công khai sẽ hiện trạng thái trống.</p>
      )}
      {value.map((c, i) => {
        const lessonCount = c.chapters.reduce((n, ch) => n + ch.lessons.length, 0);
        return (
          <section key={c.id} className="neo-card space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="min-w-0 flex-1 truncate text-base font-black">
                {i + 1}. {c.title || "(chưa đặt tên)"}
              </h3>
              <div className="flex shrink-0 gap-1">
                <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Lên trên">↑</button>
                <button type="button" onClick={() => move(i, 1)} disabled={i === value.length - 1} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Xuống dưới">↓</button>
                <button type="button" onClick={() => remove(i)} className="neo-button-danger min-h-9 px-3 py-1 text-sm">Xoá</button>
              </div>
            </div>
            <p className="text-xs font-semibold text-[var(--muted)]">
              ID: {c.id} · {c.chapters.length} chương · {lessonCount} bài (chỉ đọc)
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={label}>
                Tiêu đề
                <input value={c.title} onChange={(e) => update(i, { title: e.target.value })} className={field} />
              </label>
              <label className={label}>
                Cấp độ yêu cầu
                <input value={c.requiredLevel} onChange={(e) => update(i, { requiredLevel: e.target.value })} placeholder="Beginner" className={field} />
              </label>
              <label className={label}>
                Số bài học
                <input type="number" min={0} value={c.sessionsCount} onChange={(e) => update(i, { sessionsCount: Number(e.target.value) || 0 })} className={field} />
              </label>
              <label className={label}>
                Thời lượng ước tính
                <input value={c.estimatedDuration} onChange={(e) => update(i, { estimatedDuration: e.target.value })} placeholder="20 giờ" className={field} />
              </label>
              <label className={label}>
                Giá (VNĐ, 0 = miễn phí)
                <input type="number" min={0} value={c.price} onChange={(e) => update(i, { price: Number(e.target.value) || 0 })} className={field} />
              </label>
              <label className={label}>
                Tags (phân tách dấu phẩy)
                <input
                  value={c.tags.join(", ")}
                  onChange={(e) =>
                    update(i, { tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })
                  }
                  placeholder="n8n, Automation, AI Agent"
                  className={field}
                />
              </label>
            </div>
            <label className={label}>
              Ảnh thu nhỏ (URL)
              <input value={c.coverUrl} onChange={(e) => update(i, { coverUrl: e.target.value })} placeholder="https://…" className={field} />
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-sm font-bold">
              <input
                type="checkbox"
                checked={c.hidden === true}
                onChange={(e) => update(i, { hidden: e.target.checked })}
                className="size-5 accent-[var(--primary)]"
              />
              Ẩn khỏi trang công khai
            </label>
          </section>
        );
      })}
    </div>
  );
}
