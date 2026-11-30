// Editor quản lý khoá học cho /admin/content — controlled component.
// Sửa được toàn bộ: thông tin khoá học + chương + bài học (tiêu đề, link video,
// link tải tài liệu, trắc nghiệm). Lưu qua SaveBar của trang (key cms_courses).
"use client";

import type { CmsCourse } from "@/app/lib/cms";
import type { CourseChapter, CourseLesson } from "@/app/lib/chocode/course";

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

  function updateChapter(index: number, ci: number, patch: Partial<CourseChapter>) {
    const course = value[index];
    update(index, { chapters: course.chapters.map((ch, j) => (j === ci ? { ...ch, ...patch } : ch)) });
  }

  function addChapter(index: number) {
    const course = value[index];
    update(index, {
      chapters: [...course.chapters, { title: `Chương ${course.chapters.length + 1}`, lessons: [{ title: "Bài học mới", videoUrl: null, hasQuiz: false }] }],
    });
  }

  function removeChapter(index: number, ci: number) {
    const course = value[index];
    update(index, { chapters: course.chapters.filter((_, j) => j !== ci) });
  }

  function moveChapter(index: number, ci: number, dir: -1 | 1) {
    const course = value[index];
    const next = [...course.chapters];
    const j = ci + dir;
    if (j < 0 || j >= next.length) return;
    [next[ci], next[j]] = [next[j], next[ci]];
    update(index, { chapters: next });
  }

  function updateLesson(index: number, ci: number, li: number, patch: Partial<CourseLesson>) {
    const course = value[index];
    update(index, {
      chapters: course.chapters.map((ch, j) =>
        j === ci ? { ...ch, lessons: ch.lessons.map((l, k) => (k === li ? { ...l, ...patch } : l)) } : ch,
      ),
    });
  }

  function addLesson(index: number, ci: number) {
    const course = value[index];
    update(index, {
      chapters: course.chapters.map((ch, j) =>
        j === ci ? { ...ch, lessons: [...ch.lessons, { title: "Bài học mới", videoUrl: null, hasQuiz: false }] } : ch,
      ),
    });
  }

  function removeLesson(index: number, ci: number, li: number) {
    const course = value[index];
    update(index, {
      chapters: course.chapters.map((ch, j) =>
        j === ci ? { ...ch, lessons: ch.lessons.filter((_, k) => k !== li) } : ch,
      ),
    });
  }

  function moveLesson(index: number, ci: number, li: number, dir: -1 | 1) {
    const course = value[index];
    update(index, {
      chapters: course.chapters.map((ch, j) => {
        if (j !== ci) return ch;
        const next = [...ch.lessons];
        const k = li + dir;
        if (k < 0 || k >= next.length) return ch;
        [next[li], next[k]] = [next[k], next[li]];
        return { ...ch, lessons: next };
      }),
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">{value.length} khoá học</p>
        <button type="button" onClick={add} className="neo-button min-h-10 px-4 py-2 text-sm">
          + Thêm khoá học
        </button>
      </div>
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
              ID: {c.id} · {c.chapters.length} chương · {lessonCount} bài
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

            <div className="space-y-3 border-t border-[var(--border-strong)] pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-black">
                  Chương &amp; bài học ({c.chapters.length} chương · {lessonCount} bài)
                </p>
                <button type="button" onClick={() => addChapter(i)} className="neo-button-secondary min-h-9 px-3 py-1 text-sm">
                  + Thêm chương
                </button>
              </div>
              {c.chapters.length === 0 && (
                <p className="text-xs font-semibold text-[var(--muted)]">Chưa có chương nào — bấm Thêm chương để bắt đầu.</p>
              )}
              {c.chapters.map((ch, ci) => (
                <div key={ci} className="space-y-2 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-3">
                  <div className="flex items-center gap-2">
                    <input
                      value={ch.title}
                      onChange={(e) => updateChapter(i, ci, { title: e.target.value })}
                      placeholder="Tên chương"
                      aria-label="Tên chương"
                      className="neo-field min-w-0 flex-1 font-bold"
                    />
                    <button type="button" onClick={() => moveChapter(i, ci, -1)} disabled={ci === 0} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Chương lên trên">↑</button>
                    <button type="button" onClick={() => moveChapter(i, ci, 1)} disabled={ci === c.chapters.length - 1} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Chương xuống dưới">↓</button>
                    <button type="button" onClick={() => removeChapter(i, ci)} className="neo-button-danger min-h-9 px-3 py-1 text-sm">Xoá chương</button>
                  </div>
                  {ch.lessons.map((lesson, li) => (
                    <div key={li} className="space-y-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] p-3">
                      <div className="flex items-center gap-2">
                        <input
                          value={lesson.title}
                          onChange={(e) => updateLesson(i, ci, li, { title: e.target.value })}
                          placeholder="Tên bài học"
                          aria-label="Tên bài học"
                          className="neo-field min-w-0 flex-1"
                        />
                        <button type="button" onClick={() => moveLesson(i, ci, li, -1)} disabled={li === 0} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Bài lên trên">↑</button>
                        <button type="button" onClick={() => moveLesson(i, ci, li, 1)} disabled={li === ch.lessons.length - 1} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Bài xuống dưới">↓</button>
                        <button type="button" onClick={() => removeLesson(i, ci, li)} className="neo-button-danger min-h-9 px-3 py-1 text-sm">Xoá bài</button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <label className={label}>
                          Link video (YouTube / Vimeo / Loom / mp4)
                          <input
                            value={lesson.videoUrl || ""}
                            onChange={(e) => updateLesson(i, ci, li, { videoUrl: e.target.value.trim() || null })}
                            placeholder="https://…"
                            className={field}
                          />
                        </label>
                        <label className={label}>
                          Link tải tài liệu (PDF / ZIP / …)
                          <input
                            value={lesson.downloadUrl || ""}
                            onChange={(e) => updateLesson(i, ci, li, { downloadUrl: e.target.value.trim() || null })}
                            placeholder="https://…"
                            className={field}
                          />
                        </label>
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
                        <input
                          type="checkbox"
                          checked={lesson.hasQuiz}
                          onChange={(e) => updateLesson(i, ci, li, { hasQuiz: e.target.checked })}
                          className="size-4 accent-[var(--primary)]"
                        />
                        Có trắc nghiệm
                      </label>
                    </div>
                  ))}
                  <button type="button" onClick={() => addLesson(i, ci)} className="neo-button-secondary min-h-9 px-3 py-1 text-sm">
                    + Thêm bài học
                  </button>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
