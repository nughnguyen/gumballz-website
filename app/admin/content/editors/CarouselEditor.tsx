"use client";

import { ChevronDown, ChevronUp, Plus, Trash2 } from "lucide-react";
import { BUTTON_FX_OPTIONS, HERO_ICONS, type CmsHeroSet, type CmsHeroSlide } from "../useCms";

const field = "neo-field mt-1 w-full";
const labelCls = "block text-sm font-bold";

const THEME_LABELS: Record<CmsHeroSlide["theme"], string> = {
  "hs-blue": "Xanh dương (hs-blue)",
  "hs-violet": "Tím (hs-violet)",
  "hs-sky": "Xanh nhạt / nền sáng (hs-sky)",
  "hs-amber": "Vàng hổ phách — chỉ carousel /store (hs-amber)",
  "hs-rose": "Hồng đỏ — chỉ carousel /store (hs-rose)",
  "hs-emerald": "Xanh lục — chỉ carousel /store (hs-emerald)",
};

const ART_LABELS: Record<CmsHeroSlide["art"], string> = {
  coin: "Đồng xu (coin)",
  steps: "3 thẻ bước (steps)",
  gauge: "Đồng hồ đo % (gauge)",
  none: "Không có hình (none)",
};

const FX_LABELS: Record<string, string> = {
  "": "Mặc định (không hiệu ứng riêng)",
  "fx-press": "fx-press — nhấn xuống",
  "fx-ripple": "fx-ripple — gợn sóng khi bấm",
  "fx-shine": "fx-shine — ánh sáng quét khi hover",
  "fx-shine-auto": "fx-shine-auto — ánh sáng quét tự động",
  "fx-lift": "fx-lift — nâng lên khi hover",
  "fx-glow": "fx-glow — phát sáng",
  "fx-btn": "fx-btn — hiệu ứng nút chung",
};

function emptySlide(): CmsHeroSlide {
  return {
    theme: "hs-blue",
    kicker: "",
    title: "",
    desc: "",
    price: "",
    ctaPrimary: { label: "", href: "/" },
    ctaSecondary: { label: "", href: "/" },
    points: [],
    buttonFx: "",
    art: "coin",
  };
}

export default function CarouselEditor({ value, onChange }: { value: CmsHeroSet; onChange: (v: CmsHeroSet) => void }) {
  const slides = value.slides ?? [];

  function patchSlide(i: number, patch: Partial<CmsHeroSlide>) {
    onChange({ slides: slides.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= slides.length) return;
    const next = [...slides];
    [next[i], next[j]] = [next[j], next[i]];
    onChange({ slides: next });
  }

  return (
    <div className="space-y-4">
      {slides.length === 0 && (
        <p className="text-sm font-semibold text-[var(--muted)]">
          Chưa có slide nào. Bấm “Thêm slide” để tạo slide mới (tiêu đề/mô tả nhập chữ thường, xuống dòng bằng dấu | nếu cần).
        </p>
      )}
      {slides.map((slide, i) => (
        <section key={i} className="space-y-4 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-black">Slide {i + 1}</h3>
            <span className="ml-auto flex gap-1">
              <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Đưa slide lên trước" className="neo-button min-h-9 px-2 py-1 text-xs disabled:opacity-50">
                <ChevronUp size={15} /> Lên
              </button>
              <button type="button" disabled={i === slides.length - 1} onClick={() => move(i, 1)} aria-label="Đưa slide xuống sau" className="neo-button min-h-9 px-2 py-1 text-xs disabled:opacity-50">
                <ChevronDown size={15} /> Xuống
              </button>
              <button
                type="button"
                onClick={() => onChange({ slides: slides.filter((_, j) => j !== i) })}
                aria-label={`Xoá slide ${i + 1}`}
                className="neo-button min-h-9 px-2 py-1 text-xs disabled:opacity-50"
              >
                <Trash2 size={15} /> Xoá
              </button>
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              Theme
              <select value={slide.theme} onChange={(e) => patchSlide(i, { theme: e.target.value as CmsHeroSlide["theme"] })} className={field}>
                {(Object.keys(THEME_LABELS) as CmsHeroSlide["theme"][]).map((t) => (
                  <option key={t} value={t}>
                    {THEME_LABELS[t]}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelCls}>
              Kicker (dòng nhỏ trên tiêu đề)
              <input value={slide.kicker} onChange={(e) => patchSlide(i, { kicker: e.target.value })} placeholder="Ví dụ: GumballZ • Cho thuê API TMĐT" className={field} />
            </label>
          </div>

          <label className={labelCls}>
            Tiêu đề
            <textarea value={slide.title} onChange={(e) => patchSlide(i, { title: e.target.value })} rows={2} placeholder="Tiêu đề slide" className={field} />
          </label>
          <label className={labelCls}>
            Mô tả
            <textarea value={slide.desc} onChange={(e) => patchSlide(i, { desc: e.target.value })} rows={2} placeholder="Mô tả ngắn dưới tiêu đề" className={field} />
          </label>
          <label className={labelCls}>
            Giá (để trống nếu slide không có dòng giá)
            <input value={slide.price || ""} onChange={(e) => patchSlide(i, { price: e.target.value })} placeholder="Ví dụ: Giá từ 199.000đ/tháng." className={field} />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset className="space-y-2 rounded-xl border border-[var(--border-strong)] p-3">
              <legend className="px-1 text-sm font-black">Nút chính</legend>
              <label className={labelCls}>
                Nhãn
                <input value={slide.ctaPrimary.label} onChange={(e) => patchSlide(i, { ctaPrimary: { ...slide.ctaPrimary, label: e.target.value } })} className={field} />
              </label>
              <label className={labelCls}>
                Link
                <input value={slide.ctaPrimary.href} onChange={(e) => patchSlide(i, { ctaPrimary: { ...slide.ctaPrimary, href: e.target.value } })} placeholder="/rent-api" className={field} />
              </label>
            </fieldset>
            <fieldset className="space-y-2 rounded-xl border border-[var(--border-strong)] p-3">
              <legend className="px-1 text-sm font-black">Nút phụ</legend>
              <label className={labelCls}>
                Nhãn
                <input value={slide.ctaSecondary.label} onChange={(e) => patchSlide(i, { ctaSecondary: { ...slide.ctaSecondary, label: e.target.value } })} className={field} />
              </label>
              <label className={labelCls}>
                Link
                <input value={slide.ctaSecondary.href} onChange={(e) => patchSlide(i, { ctaSecondary: { ...slide.ctaSecondary, href: e.target.value } })} placeholder="/rent-api" className={field} />
              </label>
            </fieldset>
          </div>

          <div>
            <p className="text-sm font-bold">Điểm nổi bật (points)</p>
            <div className="mt-1 space-y-2">
              {(slide.points ?? []).map((p, pi) => (
                <div key={pi} className="flex gap-2">
                  <input
                    value={p}
                    onChange={(e) => patchSlide(i, { points: (slide.points ?? []).map((x, j) => (j === pi ? e.target.value : x)) })}
                    placeholder="Ví dụ: Kích hoạt tự động"
                    className="neo-field min-w-0 flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => patchSlide(i, { points: (slide.points ?? []).filter((_, j) => j !== pi) })}
                    aria-label="Xoá dòng này"
                    className="neo-button min-h-9 shrink-0 px-2 py-1 text-xs"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              <button type="button" onClick={() => patchSlide(i, { points: [...(slide.points ?? []), ""] })} className="neo-button min-h-9 px-3 py-1 text-xs">
                <Plus size={15} /> Thêm dòng
              </button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelCls}>
              Hiệu ứng nút chính (buttonFx)
              <select value={slide.buttonFx || ""} onChange={(e) => patchSlide(i, { buttonFx: e.target.value as CmsHeroSlide["buttonFx"] })} className={field}>
                {BUTTON_FX_OPTIONS.map((fx) => (
                  <option key={fx} value={fx}>
                    {FX_LABELS[fx]}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelCls}>
              Hình minh hoạ (art)
              <select value={slide.art} onChange={(e) => patchSlide(i, { art: e.target.value as CmsHeroSlide["art"] })} className={field}>
                {(Object.keys(ART_LABELS) as CmsHeroSlide["art"][]).map((a) => (
                  <option key={a} value={a}>
                    {ART_LABELS[a]}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelCls}>
              Ảnh thu nhỏ (thumbUrl, để trống nếu không dùng)
              <input
                value={slide.thumbUrl || ""}
                onChange={(e) => patchSlide(i, { thumbUrl: e.target.value.trim() === "" ? undefined : e.target.value })}
                placeholder="https://… hoặc /banners/…"
                className={field}
              />
            </label>
            <label className={labelCls}>
              Icon (file trong public/icons/hero/)
              <select value={slide.icon || ""} onChange={(e) => patchSlide(i, { icon: e.target.value === "" ? undefined : e.target.value })} className={field}>
                <option value="">— Không dùng icon riêng —</option>
                {HERO_ICONS.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>
      ))}

      <button type="button" onClick={() => onChange({ slides: [...slides, emptySlide()] })} className="neo-button min-h-10 px-4 py-2 text-sm">
        <Plus size={16} /> Thêm slide
      </button>
    </div>
  );
}
