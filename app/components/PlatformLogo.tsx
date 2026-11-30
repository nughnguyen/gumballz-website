// Logo của nền tảng thuê API: nếu admin đã tải logo lên (logoUrl) thì hiện ảnh,
// ngược lại dùng tile màu + icon mặc định theo slug (như trang /rent-api trước đây).
import { ShoppingBag, Sparkles, Video, type LucideIcon } from "lucide-react";

const ACCENTS = {
  muse: { tile: "bg-primary-light text-primary", icon: Sparkles },
  shopee: { tile: "bg-warning-bg text-warning", icon: ShoppingBag },
  "shopee-affiliate": { tile: "bg-danger-bg text-danger", icon: ShoppingBag },
  "tiktok-app": { tile: "bg-danger-bg text-danger", icon: Video },
} as const;

export function PlatformLogo({
  logoUrl,
  slug,
  size = "size-11",
  rounded = "rounded-xl",
  tileClass,
  Icon,
}: {
  logoUrl?: string | null;
  slug: string;
  size?: string;
  rounded?: string;
  /** Lớp nền khi không có logo (mặc định theo ACCENTS) — trang chủ dùng tone riêng của strip. */
  tileClass?: string;
  /** Icon khi không có logo (mặc định theo ACCENTS) — trang chủ dùng icon riêng của strip. */
  Icon?: LucideIcon;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt=""
        className={`${size} shrink-0 ${rounded} bg-[var(--background)] object-contain p-1 ring-1 ring-[var(--card-ring)]`}
      />
    );
  }
  const accent = (ACCENTS as Record<string, (typeof ACCENTS)[keyof typeof ACCENTS]>)[slug] ?? ACCENTS.muse;
  const TileIcon = Icon ?? accent.icon;
  const tile = tileClass ?? accent.tile;
  return (
    <span className={`grid ${size} shrink-0 place-items-center ${rounded} ${tile}`}>
      <TileIcon size={20} aria-hidden="true" />
    </span>
  );
}
