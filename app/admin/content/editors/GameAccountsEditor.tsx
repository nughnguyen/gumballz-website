// Editor quản lý hub Tài khoản game (/game-accounts) + bộ chọn loại game
// ở /store/acc-game — controlled component { value, onChange }.
// - Mục con: tiêu đề/mô tả/link/icon/visible/thứ tự (như DocsEditor).
// - Loại game: nhãn/logo/ảnh bìa/visible/thứ tự; id loại game CHỈ được chọn trong số id
//   thật đang có (đọc từ /api/external-accounts/categories — cột game của
//   bảng external_game_account_categories; hiện chỉ có free_fire, lien_quan).
//   Không cho tự bịa id mới: ô thêm chỉ hiện các id thật chưa có trong list.
//   Lỗi/tải không được → fallback 2 id thật đã biết từ code acc-game.
"use client";

import { useEffect, useState } from "react";
import type { CmsGameAccounts, CmsGameAccountSection, CmsGameType } from "@/app/lib/cms";

const field = "neo-field mt-1 w-full";
const label = "text-sm font-bold";

// Nhãn mặc định cho id loại game thật (khớp badge ở /store/acc-game).
const GAME_LABELS: Record<string, string> = { free_fire: "Free Fire", lien_quan: "Liên Quân" };
// Fallback khi API danh mục không trả được (env/Supabase chưa có): 2 id thật
// duy nhất mà type Category trong app/store/acc-game/page.tsx cho phép.
const FALLBACK_GAME_IDS = ["free_fire", "lien_quan"];

function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function GameAccountsEditor({
  value,
  onChange,
}: {
  value: CmsGameAccounts;
  onChange: (v: CmsGameAccounts) => void;
}) {
  const sections = value.sections ?? [];
  const gameTypes = value.gameTypes ?? [];
  const [realGames, setRealGames] = useState<{ id: string; label: string }[]>(
    FALLBACK_GAME_IDS.map((id) => ({ id, label: GAME_LABELS[id] ?? id })),
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const r = await fetch("/api/external-accounts/categories", { cache: "no-store" });
        const d: unknown = await r.json().catch(() => null);
        const rows = (d as { data?: unknown } | null)?.data;
        if (!active || !Array.isArray(rows)) return;
        const seen: string[] = [];
        for (const row of rows) {
          const g = (row as { game?: unknown } | null)?.game;
          if (typeof g === "string" && g && !seen.includes(g)) seen.push(g);
        }
        if (seen.length > 0) {
          setRealGames(seen.map((id) => ({ id, label: GAME_LABELS[id] ?? id })));
        }
      } catch {
        // Giữ fallback 2 id thật — editor vẫn dùng được khi API lỗi.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function updateSection(index: number, patch: Partial<CmsGameAccountSection>) {
    onChange({ ...value, sections: sections.map((s, i) => (i === index ? { ...s, ...patch } : s)) });
  }

  function moveSection(index: number, dir: -1 | 1) {
    const next = [...sections];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    onChange({ ...value, sections: next });
  }

  function removeSection(index: number) {
    onChange({ ...value, sections: sections.filter((_, i) => i !== index) });
  }

  function addSection() {
    onChange({
      ...value,
      sections: [
        ...sections,
        { id: newId("game-acc"), title: "Mục mới", description: "", href: "/store/acc-game", icon: "Gamepad2", visible: true },
      ],
    });
  }

  function updateGameType(index: number, patch: Partial<CmsGameType>) {
    onChange({ ...value, gameTypes: gameTypes.map((g, i) => (i === index ? { ...g, ...patch } : g)) });
  }

  function moveGameType(index: number, dir: -1 | 1) {
    const next = [...gameTypes];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    onChange({ ...value, gameTypes: next });
  }

  function removeGameType(index: number) {
    onChange({ ...value, gameTypes: gameTypes.filter((_, i) => i !== index) });
  }

  function addGameType(id: string) {
    if (!id) return;
    onChange({
      ...value,
      gameTypes: [...gameTypes, { id, label: GAME_LABELS[id] ?? id, visible: true }],
    });
  }

  const usedIds = new Set(gameTypes.map((g) => g.id));
  const addableGames = realGames.filter((g) => !usedIds.has(g.id));

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold">{sections.length} mục con trên hub Tài khoản game</p>
          <button type="button" onClick={addSection} className="neo-button min-h-10 px-4 py-2 text-sm">
            + Thêm mục
          </button>
        </div>
        <p className="text-xs font-semibold text-[var(--muted)]">
          Các thẻ trên trang hub /game-accounts. Vòng quay may mắn không vào hub — đã có mục riêng trên sidebar
          (→ /lucky-wheel).
        </p>
        {sections.length === 0 && (
          <p className="neo-callout text-sm font-bold">Chưa có mục nào. Trang hub sẽ hiện trạng thái trống.</p>
        )}
        {sections.map((s, i) => (
          <section key={`${s.id}-${i}`} className="neo-card space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="min-w-0 flex-1 truncate text-base font-black">
                {i + 1}. {s.title || "(chưa đặt tên)"}
              </h3>
              <div className="flex shrink-0 gap-1">
                <button type="button" onClick={() => moveSection(i, -1)} disabled={i === 0} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Lên trên">↑</button>
                <button type="button" onClick={() => moveSection(i, 1)} disabled={i === sections.length - 1} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Xuống dưới">↓</button>
                <button type="button" onClick={() => removeSection(i)} className="neo-button-danger min-h-9 px-3 py-1 text-sm">Xoá</button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={label}>
                ID
                <input value={s.id} onChange={(e) => updateSection(i, { id: e.target.value })} className={field} />
              </label>
              <label className={label}>
                Icon (tên icon)
                <input value={s.icon ?? ""} onChange={(e) => updateSection(i, { icon: e.target.value })} placeholder="Gamepad2" className={field} />
              </label>
              <label className={label}>
                Tiêu đề
                <input value={s.title} onChange={(e) => updateSection(i, { title: e.target.value })} className={field} />
              </label>
              <label className={label}>
                Link
                <input value={s.href} onChange={(e) => updateSection(i, { href: e.target.value })} placeholder="/store/acc-game" className={field} />
              </label>
            </div>
            <label className={label}>
              Mô tả
              <textarea value={s.description} onChange={(e) => updateSection(i, { description: e.target.value })} rows={2} className={field} />
            </label>
            <label className="flex cursor-pointer items-center gap-3 text-sm font-bold">
              <input
                type="checkbox"
                checked={s.visible}
                onChange={(e) => updateSection(i, { visible: e.target.checked })}
                className="size-5 accent-[var(--primary)]"
              />
              Hiển thị trên trang hub
            </label>
          </section>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold">{gameTypes.length} loại game trong bộ chọn ở /store/acc-game</p>
          <label className="flex items-center gap-2 text-sm font-bold">
            Thêm loại game
            <select
              value=""
              onChange={(e) => addGameType(e.target.value)}
              disabled={addableGames.length === 0}
              className="neo-field min-h-10"
            >
              <option value="" disabled>
                {addableGames.length === 0 ? "Đã đủ các loại game có dữ liệu" : "Chọn loại game…"}
              </option>
              {addableGames.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label} ({g.id})
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-xs font-semibold text-[var(--muted)]">
          Chỉ ghi đè nhãn/ẩn/hiện/thứ tự cho loại game ĐÃ CÓ dữ liệu thật — loại nào chưa có danh mục thì không
          hiện trên trang công khai dù có thêm ở đây. Để trống là hiện tất cả loại game có dữ liệu, nhãn mặc định
          (Free Fire / Liên Quân).
        </p>
        {gameTypes.length === 0 && (
          <p className="neo-callout text-sm font-bold">
            Chưa ghi đè loại game nào — trang công khai hiện tất cả loại game có dữ liệu thật.
          </p>
        )}
        {gameTypes.map((g, i) => (
          <section key={`${g.id}-${i}`} className="neo-card space-y-3 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="min-w-0 flex-1 truncate text-base font-black">
                {i + 1}. {g.label || g.id}
              </h3>
              <div className="flex shrink-0 gap-1">
                <button type="button" onClick={() => moveGameType(i, -1)} disabled={i === 0} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Lên trên">↑</button>
                <button type="button" onClick={() => moveGameType(i, 1)} disabled={i === gameTypes.length - 1} className="neo-button-secondary min-h-9 px-3 py-1 text-sm disabled:opacity-50" aria-label="Xuống dưới">↓</button>
                <button type="button" onClick={() => removeGameType(i)} className="neo-button-danger min-h-9 px-3 py-1 text-sm">Xoá</button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={label}>
                ID loại game (từ dữ liệu thật, không sửa)
                <input value={g.id} disabled className={`${field} opacity-60`} />
              </label>
              <label className={label}>
                Nhãn hiển thị
                <input value={g.label} onChange={(e) => updateGameType(i, { label: e.target.value })} className={field} />
              </label>
              <label className={label}>
                Logo game (URL)
                <input
                  value={g.logoUrl || ""}
                  onChange={(e) => updateGameType(i, { logoUrl: e.target.value ? e.target.value : undefined })}
                  placeholder="https://…/logo.png"
                  className={field}
                />
              </label>
              <label className={label}>
                Ảnh bìa game (URL)
                <input
                  value={g.coverUrl || ""}
                  onChange={(e) => updateGameType(i, { coverUrl: e.target.value ? e.target.value : undefined })}
                  placeholder="https://…/cover.jpg"
                  className={field}
                />
              </label>
            </div>
            <p className="text-xs font-semibold text-[var(--muted)]">
              Logo hiện trong pill chọn loại game, ảnh bìa làm ảnh dự phòng cho danh mục chưa có ảnh bìa riêng. Để
              trống thì giữ icon/ảnh mặc định như hiện tại.
            </p>
            <label className="flex cursor-pointer items-center gap-3 text-sm font-bold">
              <input
                type="checkbox"
                checked={g.visible}
                onChange={(e) => updateGameType(i, { visible: e.target.checked })}
                className="size-5 accent-[var(--primary)]"
              />
              Hiển thị trong bộ chọn loại game
            </label>
          </section>
        ))}
      </div>
    </div>
  );
}
