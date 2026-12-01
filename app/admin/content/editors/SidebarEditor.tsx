"use client";

import { Plus, Trash2 } from "lucide-react";
import type { CmsSidebar, CmsSidebarGroup, CmsSidebarItem } from "../useCms";

type CmsSidebarChild = NonNullable<CmsSidebarItem["children"]>[number];

const field = "neo-field mt-1 w-full";
const labelCls = "block text-sm font-bold";

/** Tên icon lucide hay dùng trong sidebar (theo Sidebar.tsx hiện tại). */
const COMMON_ICONS = [
  "Home",
  "Package",
  "History",
  "Wallet",
  "Store",
  "GraduationCap",
  "Wrench",
  "Gamepad2",
  "KeyRound",
  "Plug",
  "Coins",
  "Dices",
  "BookOpen",
  "MessagesSquare",
  "MessageSquare",
  "MessageCircle",
  "Users",
  "ShieldCheck",
];

function emptyChild(): CmsSidebarChild {
  return { label: "", labelEn: "", href: "" };
}

function emptyItem(): CmsSidebarItem {
  return { label: "", labelEn: "", href: "/", icon: "Package", hidden: false, children: [] };
}

function emptyGroup(): CmsSidebarGroup {
  return { label: "", labelEn: "", items: [] };
}

export default function SidebarEditor({ value, onChange }: { value: CmsSidebar; onChange: (v: CmsSidebar) => void }) {
  const groups = value.groups ?? [];

  function patchGroup(gi: number, patch: Partial<CmsSidebarGroup>) {
    onChange({ groups: groups.map((g, j) => (j === gi ? { ...g, ...patch } : g)) });
  }

  function patchItem(gi: number, ii: number, patch: Partial<CmsSidebarItem>) {
    patchGroup(gi, { items: groups[gi].items.map((it, j) => (j === ii ? { ...it, ...patch } : it)) });
  }

  function patchChild(gi: number, ii: number, ci: number, patch: Partial<CmsSidebarChild>) {
    const item = groups[gi].items[ii];
    patchItem(gi, ii, { children: (item.children ?? []).map((c, j) => (j === ci ? { ...c, ...patch } : c)) });
  }

  function moveGroup(gi: number, dir: -1 | 1) {
    const j = gi + dir;
    if (j < 0 || j >= groups.length) return;
    const next = [...groups];
    [next[gi], next[j]] = [next[j], next[gi]];
    onChange({ groups: next });
  }

  function moveItem(gi: number, ii: number, dir: -1 | 1) {
    const items = groups[gi].items;
    const j = ii + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[ii], next[j]] = [next[j], next[ii]];
    patchGroup(gi, { items: next });
  }

  return (
    <div className="space-y-4">
      <p className="text-sm font-semibold text-[var(--muted)]">
        Nhãn tiếng Việt là nhãn hiển thị chính; nhãn English dùng khi người dùng chuyển ngôn ngữ sang EN (để trống thì dùng nhãn tiếng Việt).
        Mục con (children) chỉ dùng cho mục có danh sách mở rộng, ví dụ mục “Tài liệu”.
      </p>
      {groups.length === 0 && <p className="text-sm font-semibold text-[var(--muted)]">Chưa có nhóm nào. Bấm “Thêm nhóm” để tạo nhóm mới.</p>}
      {groups.map((group, gi) => (
        <section key={gi} className="space-y-4 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-black">Nhóm {gi + 1}</h3>
            <span className="ml-auto flex gap-1">
              <button type="button" disabled={gi === 0} onClick={() => moveGroup(gi, -1)} className="neo-button min-h-9 px-2 py-1 text-xs disabled:opacity-50">
                Lên
              </button>
              <button type="button" disabled={gi === groups.length - 1} onClick={() => moveGroup(gi, 1)} className="neo-button min-h-9 px-2 py-1 text-xs disabled:opacity-50">
                Xuống
              </button>
              <button type="button" onClick={() => onChange({ groups: groups.filter((_, j) => j !== gi) })} aria-label={`Xoá nhóm ${gi + 1}`} className="neo-button min-h-9 px-2 py-1 text-xs">
                <Trash2 size={15} /> Xoá nhóm
              </button>
            </span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              Tên nhóm (tiếng Việt)
              <input value={group.label} onChange={(e) => patchGroup(gi, { label: e.target.value })} placeholder="Ví dụ: Khám phá" className={field} />
            </label>
            <label className={labelCls}>
              Tên nhóm (English)
              <input value={group.labelEn || ""} onChange={(e) => patchGroup(gi, { labelEn: e.target.value })} placeholder="Ví dụ: Explore" className={field} />
            </label>
          </div>

          <div className="space-y-3">
            {(group.items ?? []).map((item, ii) => (
              <div key={ii} className="space-y-3 rounded-xl border border-[var(--border-strong)] p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-black">Mục {ii + 1}</h4>
                  <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm font-bold">
                    <input type="checkbox" checked={Boolean(item.hidden)} onChange={(e) => patchItem(gi, ii, { hidden: e.target.checked })} className="size-5 accent-[var(--primary)]" />
                    Ẩn
                  </label>
                  <button type="button" disabled={ii === 0} onClick={() => moveItem(gi, ii, -1)} className="neo-button min-h-9 px-2 py-1 text-xs disabled:opacity-50">
                    Lên
                  </button>
                  <button
                    type="button"
                    disabled={ii === (group.items ?? []).length - 1}
                    onClick={() => moveItem(gi, ii, 1)}
                    className="neo-button min-h-9 px-2 py-1 text-xs disabled:opacity-50"
                  >
                    Xuống
                  </button>
                  <button
                    type="button"
                    onClick={() => patchGroup(gi, { items: group.items.filter((_, j) => j !== ii) })}
                    aria-label={`Xoá mục ${ii + 1}`}
                    className="neo-button min-h-9 px-2 py-1 text-xs"
                  >
                    <Trash2 size={15} /> Xoá
                  </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={labelCls}>
                    Nhãn (tiếng Việt)
                    <input value={item.label} onChange={(e) => patchItem(gi, ii, { label: e.target.value })} placeholder="Ví dụ: Cửa hàng" className={field} />
                  </label>
                  <label className={labelCls}>
                    Nhãn (English)
                    <input value={item.labelEn || ""} onChange={(e) => patchItem(gi, ii, { labelEn: e.target.value })} placeholder="Ví dụ: Store" className={field} />
                  </label>
                  <label className={labelCls}>
                    Link
                    <input value={item.href} onChange={(e) => patchItem(gi, ii, { href: e.target.value })} placeholder="/store" className={field} />
                  </label>
                  <label className={labelCls}>
                    Icon (tên icon lucide)
                    <input value={item.icon || ""} onChange={(e) => patchItem(gi, ii, { icon: e.target.value })} placeholder="Store" list={`sidebar-icons-${gi}-${ii}`} className={field} />
                    <datalist id={`sidebar-icons-${gi}-${ii}`}>
                      {COMMON_ICONS.map((name) => (
                        <option key={name} value={name} />
                      ))}
                    </datalist>
                  </label>
                </div>
                <p className="text-xs font-semibold text-[var(--muted)]">Icon hay dùng: {COMMON_ICONS.join(", ")}.</p>

                <div className="space-y-2">
                  <p className="text-sm font-bold">Mục con</p>
                  {(item.children ?? []).map((child, ci) => (
                    <div key={ci} className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                      <label className={labelCls}>
                        Nhãn (vi)
                        <input value={child.label} onChange={(e) => patchChild(gi, ii, ci, { label: e.target.value })} className={field} />
                      </label>
                      <label className={labelCls}>
                        Nhãn (en)
                        <input value={child.labelEn || ""} onChange={(e) => patchChild(gi, ii, ci, { labelEn: e.target.value })} className={field} />
                      </label>
                      <label className={labelCls}>
                        Link
                        <input value={child.href} onChange={(e) => patchChild(gi, ii, ci, { href: e.target.value })} placeholder="/docs" className={field} />
                      </label>
                      <span className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => patchItem(gi, ii, { children: (item.children ?? []).filter((_, j) => j !== ci) })}
                          aria-label="Xoá mục con"
                          className="neo-button min-h-9 px-2 py-1 text-xs"
                        >
                          <Trash2 size={15} />
                        </button>
                      </span>
                    </div>
                  ))}
                  <button type="button" onClick={() => patchItem(gi, ii, { children: [...(item.children ?? []), emptyChild()] })} className="neo-button min-h-9 px-3 py-1 text-xs">
                    <Plus size={15} /> Thêm mục con
                  </button>
                </div>
              </div>
            ))}
            <button type="button" onClick={() => patchGroup(gi, { items: [...(group.items ?? []), emptyItem()] })} className="neo-button min-h-9 px-3 py-1 text-xs">
              <Plus size={15} /> Thêm mục
            </button>
          </div>
        </section>
      ))}

      <button type="button" onClick={() => onChange({ groups: [...groups, emptyGroup()] })} className="neo-button min-h-10 px-4 py-2 text-sm">
        <Plus size={16} /> Thêm nhóm
      </button>
    </div>
  );
}
