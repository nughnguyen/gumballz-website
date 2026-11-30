"use client";

// Dải ô thuê API trên trang chủ — dữ liệu từ CMS (cms_rent_apis), lỗi/trống thì
// fallback về API_PLATFORMS (cùng mẫu với /rent-api). Admin quản lý các ô
// (thêm/sửa/ẩn/logo) ở /admin/content → tab Thuê API.
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Sparkles, Store, Zap, type LucideIcon } from "lucide-react";
import { API_PLATFORMS, formatVnd } from "../lib/chocode/apis";
import { fetchCmsSettings, type CmsApiPlatform } from "@/app/lib/cms";
import { T } from "./language";
import { PlatformLogo } from "./PlatformLogo";

// Icon + tone mặc định của strip khi nền tảng chưa có logo.
const STRIP_FALLBACK: Record<string, { icon: LucideIcon; tone: string }> = {
  muse: { icon: Sparkles, tone: "bg-violet-500/10 text-violet-500" },
  "shopee-affiliate": { icon: Store, tone: "bg-orange-500/10 text-orange-500" },
  shopee: { icon: Store, tone: "bg-sky-500/10 text-sky-500" },
  "tiktok-app": { icon: Zap, tone: "bg-rose-500/10 text-rose-500" },
};

export default function RentApiStrip() {
  const [platforms, setPlatforms] = useState<CmsApiPlatform[]>(API_PLATFORMS);

  useEffect(() => {
    let active = true;
    void fetchCmsSettings(["cms_rent_apis"])
      .then((settings) => {
        if (!active) return;
        const raw = settings["cms_rent_apis"] as { platforms?: unknown } | undefined;
        if (raw && Array.isArray(raw.platforms)) {
          setPlatforms((raw.platforms as CmsApiPlatform[]).filter((p) => !p.hidden));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (platforms.length === 0) return null;

  return (
    <section aria-label="Danh mục chính">
      <ul className="flex flex-wrap gap-2.5">
        {platforms.map((p) => {
          const fb = STRIP_FALLBACK[p.slug] ?? STRIP_FALLBACK.muse;
          return (
            <li key={p.slug} className="w-full sm:w-auto sm:flex-1">
              <Link
                href={`/rent-api/${p.slug}`}
                className="group flex h-full items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-3 pr-6 shadow-[var(--elevation-card)] transition hover:bg-[var(--button-hover)]"
              >
                <PlatformLogo logoUrl={p.logoUrl} slug={p.slug} size="size-11" rounded="rounded-lg" tileClass={fb.tone} Icon={fb.icon} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-bold text-[var(--foreground)]">{p.name}</span>
                  <span className="block truncate text-xs text-[var(--muted)]">
                    <T k="home.strip.from" v={{ price: formatVnd(p.fromPrice) }} />
                  </span>
                </span>
                <ArrowUpRight size={16} className="ml-auto shrink-0 text-[var(--muted)] transition group-hover:text-[var(--primary)]" />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
