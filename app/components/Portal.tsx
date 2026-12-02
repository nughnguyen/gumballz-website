"use client";

import type { ReactNode } from "react";
import { createPortal } from "react-dom";

/** Render children ra document.body để hộp thoại position:fixed không bị
 *  neo theo thẻ cha có transform (vd .neo-card:hover { transform:
 *  translateY(-2px) } biến thẻ đang hover thành containing block cho con
 *  fixed) — hộp thoại luôn hiện giữa màn hình, không giật khi di chuột.
 *  Chỉ dùng cho dialog mở sau tương tác của user (lúc đó đã ở phía
 *  client) nên document luôn tồn tại; lúc SSR thì trả null. */
export default function Portal({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(children, document.body);
}
