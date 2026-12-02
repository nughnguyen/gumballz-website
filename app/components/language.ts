"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { chromeStrings } from "./i18n/chrome";
import { homeStoreStrings } from "./i18n/home_store";
import { shopStrings } from "./i18n/shop";
import { docsCommunityStrings } from "./i18n/docs_community";

export type Lang = "vi" | "en";
export type StrEntry = { vi: string; en: string };
export type StrDict = Record<string, StrEntry>;

const KEY = "gz-lang";
const EVENT = "gz-lang-change";

export function readLang(): Lang {
  if (typeof window === "undefined") return "vi";
  try {
    return window.localStorage.getItem(KEY) === "en" ? "en" : "vi";
  } catch {
    return "vi";
  }
}

export function setLang(lang: Lang) {
  try {
    window.localStorage.setItem(KEY, lang);
  } catch { /* không lưu được thì vẫn đổi trong phiên */ }
  document.documentElement.lang = lang;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: lang }));
}

export function useLang(): Lang {
  // Luôn khởi tạo "vi" (giống server) rồi đồng bộ sau mount: tránh hydration
  // mismatch khi localStorage đã lưu "en" (server luôn render tiếng Việt).
  // Lần vẽ đầu sau mount vẫn là VI, effect đổi sang EN ngay sau đó.
  const [lang, setLangState] = useState<Lang>("vi");
  useEffect(() => {
    setLangState(readLang());
    const onChange = (e: Event) => setLangState((e as CustomEvent<Lang>).detail ?? readLang());
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) setLangState(readLang()); };
    window.addEventListener(EVENT, onChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, onChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  return lang;
}

const STRINGS: StrDict = {
  "nav.account": { vi: "Tài khoản", en: "Account" },
  "nav.home": { vi: "Trang chủ", en: "Home" },
  "nav.orders": { vi: "Đơn dịch vụ", en: "Service orders" },
  "nav.purchased": { vi: "Đã mua", en: "Purchased" },
  "nav.wallet": { vi: "Ví tiền", en: "Wallet" },
  "nav.explore": { vi: "Khám phá", en: "Explore" },
  "nav.products": { vi: "Sản phẩm", en: "Products" },
  "nav.courses": { vi: "Khoá học", en: "Courses" },
  "nav.tools": { vi: "Thư viện Tool", en: "Tool library" },
  "nav.gameAccounts": { vi: "Tài khoản game", en: "Game accounts" },
  "nav.keys": { vi: "Key", en: "Keys" },
  "nav.coiz": { vi: "Nạp Coiz", en: "Top up Coiz" },
  "nav.luckyWheel": { vi: "Vòng quay may mắn", en: "Lucky wheel" },
  "nav.docs": { vi: "Tài liệu", en: "Docs" },
  "nav.community": { vi: "Cộng đồng", en: "Community" },
  "nav.forum": { vi: "Diễn đàn", en: "Forum" },
  "nav.messages": { vi: "Tin nhắn", en: "Messages" },
  "nav.assistant": { vi: "Trợ lý AI", en: "AI assistant" },
  "nav.contact": { vi: "Liên hệ", en: "Contact" },
  "nav.selling": { vi: "Bán hàng", en: "Selling" },
  "nav.myShop": { vi: "Gian hàng của tôi", en: "My shop" },
  "nav.admin": { vi: "Quản trị", en: "Admin" },
  "nav.adminPage": { vi: "Trang Admin", en: "Admin panel" },
  "docs.overview": { vi: "Bắt đầu tại GumballZ", en: "Getting started" },
  "docs.keyActivation": { vi: "Nhận và kích hoạt key", en: "Receive & activate keys" },
  "docs.mcInstall": { vi: "Cài đặt GumballZPay", en: "Install GumballZPay" },
  "docs.mcCommands": { vi: "Lệnh & mã nhận thưởng", en: "Commands & reward codes" },
  "docs.robloxScript": { vi: "Khởi chạy Roblox Script", en: "Run Roblox Script" },
  "docs.all": { vi: "Tất cả tài liệu", en: "All docs" },
  "sidebar.promo": { vi: "Tool, key bản quyền và Coiz — xem rõ giá và trạng thái trước khi mua.", en: "Tools, license keys and Coiz — check the price and status before buying." },
  "sidebar.openStore": { vi: "Mở cửa hàng →", en: "Open store →" },
  "topbar.order": { vi: "Đặt đơn", en: "Order" },
  "topbar.login": { vi: "Đăng nhập", en: "Log in" },
  "topbar.notifications": { vi: "Thông báo", en: "Notifications" },
  "topbar.accountMenu": { vi: "Menu tài khoản", en: "Account menu" },
  "topbar.openMenu": { vi: "Mở menu", en: "Open menu" },
  "menu.profile": { vi: "Hồ sơ", en: "Profile" },
  "menu.theme": { vi: "Giao diện", en: "Theme" },
  "menu.light": { vi: "Sáng", en: "Light" },
  "menu.dark": { vi: "Tối", en: "Dark" },
  "menu.system": { vi: "Hệ thống", en: "System" },
  "menu.language": { vi: "Ngôn ngữ", en: "Language" },
  "menu.systemNotifications": { vi: "Thông báo hệ thống", en: "System notices" },
  "menu.logout": { vi: "Đăng xuất", en: "Log out" },
  "notif.empty": { vi: "Chưa có thông báo nào.", en: "No notifications yet." },
  "notif.emptySub": { vi: "Thông báo về đơn hàng và ví sẽ xuất hiện tại đây.", en: "Order and wallet notifications will appear here." },
  "notif.markAllRead": { vi: "Đánh dấu đã đọc tất cả", en: "Mark all as read" },
  ...chromeStrings,
  ...homeStoreStrings,
  ...shopStrings,
  ...docsCommunityStrings,
};

export function t(lang: Lang, key: string): string {
  const entry = STRINGS[key];
  if (!entry) return key;
  return entry[lang];
}

// Dịch có chèn biến: dict ghi "Còn {n} tài khoản" / "{n} accounts left".
export function tf(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  let s = t(lang, key);
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

// Dịch có fallback: dùng cho nội dung dữ liệu (vd mô tả API/tool theo id) —
// key chưa có thì giữ nguyên chuỗi gốc thay vì hiện key thô.
export function tOr(lang: Lang, key: string, fallback: string): string {
  return STRINGS[key] ? t(lang, key) : fallback;
}

export function useT(): (key: string, vars?: Record<string, string | number>) => string {
  const lang = useLang();
  return (key, vars) => tf(lang, key, vars);
}

// Component dịch dùng trong Server Component: lần render đầu (SSR + hydration)
// luôn là tiếng Việt nên khớp server, sau mount useLang đổi sang ngôn ngữ đã
// lưu mà không gây lỗi hydration.
export function T({ k, v }: { k: string; v?: Record<string, string | number> }): ReactNode {
  const lang = useLang();
  return tf(lang, k, v);
}
