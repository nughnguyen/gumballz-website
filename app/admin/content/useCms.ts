"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { supabase } from "@/app/utils/supabaseClient";

/* ------------------------------------------------------------------ */
/* Types CMS — nguồn thật là @/app/lib/cms (Agent 1). Các type wrapper */
/* ({slides}, {title, actions}, {groups}) là hình dạng value lưu DB   */
/* theo đúng contract + validateCmsValue; chúng không nằm trong cms.ts */
/* nên định nghĩa tại đây. HERO_ICONS / BUTTON_FX_OPTIONS re-export   */
/* từ cms.ts để khỏi lệch.                                            */
/* ------------------------------------------------------------------ */

import {
  BUTTON_FX_OPTIONS,
  HERO_ICONS,
  type CmsHeroSlide,
  type CmsHomeAction,
  type CmsSidebarGroup,
  type CmsSidebarItem,
} from "@/app/lib/cms";

export { BUTTON_FX_OPTIONS, HERO_ICONS };
export type { CmsHeroSlide, CmsHomeAction, CmsSidebarGroup, CmsSidebarItem };

export type CmsHeroSet = { slides: CmsHeroSlide[] };

export type CmsHomeActions = {
  title: string;
  titleEn?: string;
  actions: CmsHomeAction[];
};

export type CmsSidebar = { groups: CmsSidebarGroup[] };

export type CmsPurchasesMode = { mode: "list" | "lookup" | "transaction" };

/** Cài đặt ví & rút tiền: key cms_wallet. */
export type CmsWallet = { minWithdraw: number; withdrawFeePercent: number };

/** Giá trị gộp cho ContactEditor: page tách ra thành 4 key CMS riêng. */
export type CmsContactValue = {
  email: string;
  discordUrl: string;
  telegramUrl: string;
  zaloUrl: string;
};

export type CmsEditor<T> = {
  value: T;
  setValue: Dispatch<SetStateAction<T>>;
  loading: boolean;
  saving: boolean;
  error: string;
  savedAt: string;
  /** true khi API báo bảng site_settings chưa có — vẫn cho sửa, save sẽ lỗi. */
  settingsMissing: boolean;
  save: () => Promise<void>;
};

/**
 * Hook dùng chung cho 1 key CMS.
 * Load khi mount: GET /api/admin/cms?key= (Bearer token như settings page);
 * value = value DB nếu exists, ngược lại fallback. save() POST { key, value }.
 * Lỗi (kể cả route chưa tồn tại / bảng chưa có) được giữ trong `error` để UI hiển thị.
 */
export function useCmsEditor<T>(key: string, fallback: T): CmsEditor<T> {
  const [value, setValue] = useState<T>(fallback);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedAt, setSavedAt] = useState("");
  const [settingsMissing, setSettingsMissing] = useState(false);
  // fallback chỉ dùng làm giá trị khởi đầu — giữ qua ref để không fetch lại mỗi render.
  const fallbackRef = useRef(fallback);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const r = await fetch(`/api/admin/cms?key=${encodeURIComponent(key)}`, {
          headers: { Authorization: `Bearer ${data.session?.access_token || ""}` },
          cache: "no-store",
        });
        const d: unknown = await r.json().catch(() => null);
        if (!active) return;
        const obj = (d && typeof d === "object" ? d : {}) as Record<string, unknown>;
        if (typeof obj.settingsMissing === "boolean") setSettingsMissing(obj.settingsMissing);
        if (!r.ok || obj.success === false) {
          throw new Error(typeof obj.error === "string" && obj.error ? obj.error : `Không tải được nội dung (HTTP ${r.status}).`);
        }
        setValue(obj.exists ? (obj.value as T) : fallbackRef.current);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Không tải được nội dung.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [key]);

  const save = useCallback(async () => {
    setSaving(true);
    setError("");
    try {
      const { data } = await supabase.auth.getSession();
      const r = await fetch("/api/admin/cms", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${data.session?.access_token || ""}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ key, value }),
      });
      const d: unknown = await r.json().catch(() => null);
      const obj = (d && typeof d === "object" ? d : {}) as Record<string, unknown>;
      if (!r.ok || obj.success === false) {
        throw new Error(typeof obj.error === "string" && obj.error ? obj.error : `Không lưu được (HTTP ${r.status}).`);
      }
      setSavedAt(new Date().toLocaleString("vi-VN"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không lưu được.");
    } finally {
      setSaving(false);
    }
  }, [key, value]);

  return { value, setValue, loading, saving, error, savedAt, settingsMissing, save };
}
