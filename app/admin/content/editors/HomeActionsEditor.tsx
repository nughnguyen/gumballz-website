"use client";

import { Plus, Trash2 } from "lucide-react";
import type { CmsHomeAction, CmsHomeActions } from "../useCms";

const field = "neo-field mt-1 w-full";
const labelCls = "block text-sm font-bold";

/** Tên icon lucide hay dùng cho các chip hành động (giống HomeSearch). */
const COMMON_ICONS = ["Box", "Globe", "Wrench", "Bot", "Zap", "Search", "Store", "KeyRound", "Coins", "GraduationCap", "MessageCircle", "Package"];

function emptyAction(): CmsHomeAction {
  return { label: "", labelEn: "", href: "/orders/new", icon: "Box", hidden: false };
}

export default function HomeActionsEditor({ value, onChange }: { value: CmsHomeActions; onChange: (v: CmsHomeActions) => void }) {
  const actions = value.actions ?? [];

  function patchAction(i: number, patch: Partial<CmsHomeAction>) {
    onChange({ ...value, actions: actions.map((a, j) => (j === i ? { ...a, ...patch } : a)) });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={labelCls}>
          Tiêu đề (tiếng Việt)
          <input value={value.title} onChange={(e) => onChange({ ...value, title: e.target.value })} placeholder="Bạn cần làm gì hôm nay?" className={field} />
        </label>
        <label className={labelCls}>
          Tiêu đề (English, để trống nếu chưa dịch)
          <input value={value.titleEn || ""} onChange={(e) => onChange({ ...value, titleEn: e.target.value })} placeholder="What do you need today?" className={field} />
        </label>
      </div>

      <p className="text-sm font-bold">Danh sách hành động (chip dưới ô tìm kiếm)</p>
      {actions.length === 0 && <p className="text-sm font-semibold text-[var(--muted)]">Chưa có hành động nào. Bấm “Thêm hành động” để tạo mới.</p>}
      <div className="space-y-3">
        {actions.map((action, i) => (
          <section key={i} className="space-y-3 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-4">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black">Hành động {i + 1}</h3>
              <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={Boolean(action.hidden)}
                  onChange={(e) => patchAction(i, { hidden: e.target.checked })}
                  className="size-5 accent-[var(--primary)]"
                />
                Ẩn
              </label>
              <button
                type="button"
                onClick={() => onChange({ ...value, actions: actions.filter((_, j) => j !== i) })}
                aria-label={`Xoá hành động ${i + 1}`}
                className="neo-button min-h-9 px-2 py-1 text-xs"
              >
                <Trash2 size={15} /> Xoá
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelCls}>
                Nhãn (tiếng Việt)
                <input value={action.label} onChange={(e) => patchAction(i, { label: e.target.value })} placeholder="Ví dụ: Tool / Script" className={field} />
              </label>
              <label className={labelCls}>
                Nhãn (English)
                <input value={action.labelEn || ""} onChange={(e) => patchAction(i, { labelEn: e.target.value })} placeholder="Ví dụ: Tool / Script" className={field} />
              </label>
              <label className={labelCls}>
                Link
                <input value={action.href} onChange={(e) => patchAction(i, { href: e.target.value })} placeholder="/orders/new" className={field} />
              </label>
              <label className={labelCls}>
                Icon (tên icon lucide)
                <input value={action.icon} onChange={(e) => patchAction(i, { icon: e.target.value })} placeholder="Box" list={`home-action-icons-${i}`} className={field} />
                <datalist id={`home-action-icons-${i}`}>
                  {COMMON_ICONS.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>
              </label>
            </div>
            <p className="text-xs font-semibold text-[var(--muted)]">Icon hay dùng: {COMMON_ICONS.join(", ")}.</p>
          </section>
        ))}
      </div>

      <button type="button" onClick={() => onChange({ ...value, actions: [...actions, emptyAction()] })} className="neo-button min-h-10 px-4 py-2 text-sm">
        <Plus size={16} /> Thêm hành động
      </button>
    </div>
  );
}
