// Chế độ giao diện: "light" | "dark" | "system" (theo hệ thống).
// Lưu trong localStorage key "gz-theme"; script inline trong layout.tsx
// áp dụng cùng logic này trước khi paint để không chớp giao diện.

export type ThemeMode = "light" | "dark" | "system";

let systemMedia: MediaQueryList | null = null;

export function readThemeMode(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  try {
    const t = localStorage.getItem("gz-theme");
    if (t === "light" || t === "dark" || t === "system") return t;
  } catch { /* ignore */ }
  return "dark";
}

export function isDarkNow(): boolean {
  if (typeof window === "undefined") return true;
  const mode = readThemeMode();
  if (mode === "dark") return true;
  if (mode === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyTheme(mode: ThemeMode) {
  try { localStorage.setItem("gz-theme", mode); } catch { /* ignore */ }
  if (systemMedia) { systemMedia.onchange = null; systemMedia = null; }
  let dark = mode === "dark";
  if (mode === "system") {
    systemMedia = window.matchMedia("(prefers-color-scheme: dark)");
    dark = systemMedia.matches;
    systemMedia.onchange = () => document.documentElement.classList.toggle("dark", systemMedia?.matches ?? true);
  }
  document.documentElement.classList.toggle("dark", dark);
  // Báo cho Topbar (icon mặt trời/trăng) và mọi nơi khác đang hiển thị
  // trạng thái theme biết để đồng bộ — applyTheme có thể được gọi từ
  // AccountMenu trong lúc Topbar không re-render.
  if (typeof window !== "undefined") window.dispatchEvent(new Event("gz-theme-change"));
}
