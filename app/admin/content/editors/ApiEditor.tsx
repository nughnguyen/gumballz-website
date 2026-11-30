// Editor quản lý nền tảng thuê API cho /admin/content — controlled component.
// Slug tự sinh từ tên (chỉ ký tự URL-safe), kiểm tra trùng; slug của nền tảng
// đã có chỉ hiển thị (không sửa) để không gãy link /rent-api/[slug].
"use client";

import { useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import type { CmsApiPlatform } from "@/app/lib/cms";

const field = "neo-field mt-1 w-full";
const label = "text-sm font-bold";
const KNOWN_GROUPS = ["AI Suite", "E-commerce API", "Social API"];

function slugify(name: string): string {
  const base = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "api";
}

function newId(): string {
  return `plan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function ApiEditor({
  value,
  onChange,
}: {
  value: CmsApiPlatform[];
  onChange: (v: CmsApiPlatform[]) => void;
}) {
  const groups = Array.from(new Set([...KNOWN_GROUPS, ...value.map((p) => p.group).filter(Boolean)]));
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [logoError, setLogoError] = useState("");
  const [logoErrorIndex, setLogoErrorIndex] = useState<number | null>(null);

  async function uploadLogo(index: number, fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024 || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setLogoError("Chỉ nhận ảnh JPG, PNG hoặc WebP, tối đa 10MB.");
      setLogoErrorIndex(index);
      return;
    }
    setUploadingIndex(index);
    setLogoError("");
    setLogoErrorIndex(null);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) throw new Error("Phiên đăng nhập đã hết hạn.");
      const response = await fetch("/api/admin/rent-api/logo", {
        method: "POST",
        headers: { Authorization: `Bearer ${data.session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ files: [{ type: file.type, size: file.size }] }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Không tải được logo.");
      const upload = result.uploads?.[0] as { path: string; token: string; url: string } | undefined;
      if (!upload) throw new Error("Không nhận được thông tin upload từ máy chủ.");
      const { error } = await supabase.storage.from("game-account-screenshots").uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
      if (error) throw new Error(`Không tải được logo lên Supabase Storage: ${error.message}`);
      update(index, { logoUrl: upload.url });
    } catch (cause) {
      setLogoError(cause instanceof Error ? cause.message : "Không tải được logo.");
      setLogoErrorIndex(index);
    } finally {
      setUploadingIndex(null);
    }
  }

  function update(index: number, patch: Partial<CmsApiPlatform>) {
    onChange(value.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  }

  function remove(index: number) {
    onChange(value.filter((_, i) => i !== index));
  }

  function add() {
    const name = "API mới";
    let slug = slugify(name);
    const taken = new Set(value.map((p) => p.slug));
    if (taken.has(slug)) {
      let n = 2;
      while (taken.has(`${slug}-${n}`)) n += 1;
      slug = `${slug}-${n}`;
    }
    onChange([
      ...value,
      {
        slug,
        name,
        group: "AI Suite",
        baseUrl: "",
        description: "",
        highlights: [],
        cardEndpointLabel: "",
        fromPrice: 0,
        introEndpointCount: 0,
        introGroupCount: 0,
        introPlatformName: name,
        freeQuota: 0,
        freeRate: 0,
        cycleDiscounts: { 3: 0, 6: 0, 12: 0 },
        plans: [
          {
            id: "free",
            name: "Free",
            description: "Có API key là dùng được.",
            priceMonthly: 0,
            requestsPerMonth: 0,
            rateLimitPerMin: 0,
            features: [],
          },
        ],
        hidden: false,
      },
    ]);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-bold">{value.length} nền tảng API</p>
        <button type="button" onClick={add} className="neo-button min-h-10 px-4 py-2 text-sm">
          + Thêm nền tảng
        </button>
      </div>
      <p className="text-xs font-semibold text-[var(--muted)]">
        Slug tự sinh từ tên (chỉ ký tự URL-safe, tự thêm hậu tố nếu trùng). Slug đã có không sửa được để
        không gãy link /rent-api/[slug].
      </p>
      {value.length === 0 && (
        <p className="neo-callout text-sm font-bold">Chưa có API nào. Trang công khai sẽ hiện trạng thái trống.</p>
      )}
      {value.map((p, i) => (
        <section key={p.slug} className="neo-card space-y-3 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="min-w-0 flex-1 truncate text-base font-black">
              {i + 1}. {p.name || "(chưa đặt tên)"}
            </h3>
            <button type="button" onClick={() => remove(i)} className="neo-button-danger min-h-9 shrink-0 px-3 py-1 text-sm">
              Xoá
            </button>
          </div>
          <p className="text-xs font-semibold text-[var(--muted)]">Slug: {p.slug} (không sửa)</p>
          <div className="space-y-2">
            <p className={label}>Logo ứng dụng</p>
            {p.logoUrl ? (
              <div className="flex items-center gap-3">
                <img src={p.logoUrl} alt={`Logo ${p.name || "API"}`} className="size-16 shrink-0 rounded-xl border border-[var(--border-strong)] bg-[var(--background)] object-contain p-1" />
                <button type="button" onClick={() => update(i, { logoUrl: undefined })} className="neo-button-danger inline-flex min-h-9 shrink-0 items-center gap-1.5 px-3 py-1 text-sm">
                  <Trash2 size={15} /> Xoá logo
                </button>
              </div>
            ) : null}
            <input
              value={p.logoUrl || ""}
              onChange={(e) => update(i, { logoUrl: e.target.value ? e.target.value : undefined })}
              placeholder="Dán URL logo https://…"
              className={field}
            />
            <div>
              <label className="neo-button-secondary inline-flex min-h-9 cursor-pointer items-center gap-1.5 px-3 py-1 text-sm">
                <Upload size={15} /> Tải logo từ máy
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    void uploadLogo(i, e.target.files);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </div>
            <p className="text-xs font-semibold text-[var(--muted)]">
              JPG, PNG hoặc WebP · tối đa 10MB · PNG nền trong suốt hiển thị đẹp nhất. Để trống sẽ dùng icon mặc định.
            </p>
            {uploadingIndex === i && <p className="text-xs font-bold text-[var(--muted)]">Đang tải logo…</p>}
            {logoErrorIndex === i && logoError && (
              <p role="alert" className="text-xs font-bold text-[var(--danger)]">
                {logoError}
              </p>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className={label}>
              Tên nền tảng
              <input value={p.name} onChange={(e) => update(i, { name: e.target.value })} className={field} />
            </label>
            <label className={label}>
              Nhóm
              <select value={p.group} onChange={(e) => update(i, { group: e.target.value as CmsApiPlatform["group"] })} className={field}>
                {groups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>
            <label className={label}>
              Nhãn endpoint trên thẻ
              <input value={p.cardEndpointLabel} onChange={(e) => update(i, { cardEndpointLabel: e.target.value })} placeholder="169 endpoint Muse from Meta" className={field} />
            </label>
            <label className={label}>
              Base URL
              <input value={p.baseUrl} onChange={(e) => update(i, { baseUrl: e.target.value })} placeholder="https://…" className={field} />
            </label>
            <label className={label}>
              Giá từ (VNĐ/tháng)
              <input type="number" min={0} value={p.fromPrice} onChange={(e) => update(i, { fromPrice: Number(e.target.value) || 0 })} className={field} />
            </label>
            <label className={label}>
              Tên nền tảng (mục giới thiệu)
              <input value={p.introPlatformName} onChange={(e) => update(i, { introPlatformName: e.target.value })} className={field} />
            </label>
            <label className={label}>
              Số endpoint (giới thiệu)
              <input type="number" min={0} value={p.introEndpointCount} onChange={(e) => update(i, { introEndpointCount: Number(e.target.value) || 0 })} className={field} />
            </label>
            <label className={label}>
              Số nhóm endpoint (giới thiệu)
              <input type="number" min={0} value={p.introGroupCount} onChange={(e) => update(i, { introGroupCount: Number(e.target.value) || 0 })} className={field} />
            </label>
            <label className={label}>
              Hạn mức Free (lượt/tháng)
              <input type="number" min={0} value={p.freeQuota} onChange={(e) => update(i, { freeQuota: Number(e.target.value) || 0 })} className={field} />
            </label>
            <label className={label}>
              Tốc độ Free (lượt/phút)
              <input type="number" min={0} value={p.freeRate} onChange={(e) => update(i, { freeRate: Number(e.target.value) || 0 })} className={field} />
            </label>
          </div>
          <label className={label}>
            Mô tả
            <textarea value={p.description} onChange={(e) => update(i, { description: e.target.value })} rows={2} className={field} />
          </label>
          <div className="space-y-2">
            <p className={label}>Điểm nổi bật</p>
            {p.highlights.map((h, hi) => (
              <div key={hi} className="flex gap-2">
                <input
                  value={h}
                  onChange={(e) =>
                    update(i, { highlights: p.highlights.map((x, j) => (j === hi ? e.target.value : x)) })
                  }
                  className="neo-field min-w-0 flex-1"
                />
                <button
                  type="button"
                  onClick={() => update(i, { highlights: p.highlights.filter((_, j) => j !== hi) })}
                  className="neo-button-danger min-h-10 shrink-0 px-3 text-sm"
                >
                  Xoá
                </button>
              </div>
            ))}
            <button type="button" onClick={() => update(i, { highlights: [...p.highlights, ""] })} className="neo-button-secondary min-h-9 px-3 py-1 text-sm">
              + Thêm dòng
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={label}>
              Giảm giá 3 tháng (%)
              <input type="number" min={0} max={100} value={p.cycleDiscounts[3]} onChange={(e) => update(i, { cycleDiscounts: { ...p.cycleDiscounts, 3: Number(e.target.value) || 0 } })} className={field} />
            </label>
            <label className={label}>
              Giảm giá 6 tháng (%)
              <input type="number" min={0} max={100} value={p.cycleDiscounts[6]} onChange={(e) => update(i, { cycleDiscounts: { ...p.cycleDiscounts, 6: Number(e.target.value) || 0 } })} className={field} />
            </label>
            <label className={label}>
              Giảm giá 12 tháng (%)
              <input type="number" min={0} max={100} value={p.cycleDiscounts[12]} onChange={(e) => update(i, { cycleDiscounts: { ...p.cycleDiscounts, 12: Number(e.target.value) || 0 } })} className={field} />
            </label>
          </div>
          <div className="space-y-2">
            <p className={label}>Các gói</p>
            {p.plans.map((plan, pi) => (
              <div key={plan.id} className="grid gap-2 rounded-xl bg-[var(--background)] p-3 sm:grid-cols-[1fr_110px_110px_110px_auto]">
                <input
                  value={plan.name}
                  onChange={(e) => update(i, { plans: p.plans.map((x, j) => (j === pi ? { ...x, name: e.target.value } : x)) })}
                  placeholder="Tên gói"
                  aria-label="Tên gói"
                  className="neo-field min-w-0 w-full"
                />
                <label className="text-xs font-bold">
                  Giá/tháng
                  <input type="number" min={-1} value={plan.priceMonthly} onChange={(e) => update(i, { plans: p.plans.map((x, j) => (j === pi ? { ...x, priceMonthly: Number(e.target.value) || 0 } : x)) })} className="neo-field mt-1 w-full" />
                </label>
                <label className="text-xs font-bold">
                  Lượt/tháng
                  <input type="number" min={0} value={plan.requestsPerMonth} onChange={(e) => update(i, { plans: p.plans.map((x, j) => (j === pi ? { ...x, requestsPerMonth: Number(e.target.value) || 0 } : x)) })} className="neo-field mt-1 w-full" />
                </label>
                <label className="text-xs font-bold">
                  Lượt/phút
                  <input type="number" min={0} value={plan.rateLimitPerMin} onChange={(e) => update(i, { plans: p.plans.map((x, j) => (j === pi ? { ...x, rateLimitPerMin: Number(e.target.value) || 0 } : x)) })} className="neo-field mt-1 w-full" />
                </label>
                <button
                  type="button"
                  onClick={() => update(i, { plans: p.plans.filter((_, j) => j !== pi) })}
                  className="neo-button-danger min-h-10 self-end px-3 text-sm"
                >
                  Xoá
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                update(i, {
                  plans: [
                    ...p.plans,
                    { id: newId(), name: "Gói mới", description: "", priceMonthly: 0, requestsPerMonth: 0, rateLimitPerMin: 0, features: [] },
                  ],
                })
              }
              className="neo-button-secondary min-h-9 px-3 py-1 text-sm"
            >
              + Thêm gói
            </button>
          </div>
          <label className="flex cursor-pointer items-center gap-3 text-sm font-bold">
            <input
              type="checkbox"
              checked={p.hidden === true}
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
