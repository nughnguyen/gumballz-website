"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { applyTheme, isDarkNow } from "./theme";

export default function ThemeToggle() {
  // Lazy init: chế độ đã lưu ("light" | "dark" | "system") — script inline
  // trong layout.tsx đã áp dụng trước khi paint, không chớp / không lệch.
  const [dark, setDark] = useState(() => isDarkNow());

  function toggle() {
    const next = !dark;
    setDark(next);
    applyTheme(next ? "dark" : "light");
  }

  return (
    <button type="button" onClick={toggle} aria-label={dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"} title={dark ? "Giao diện sáng" : "Giao diện tối"} className="grid size-10 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] shadow-[var(--elevation-card)] transition hover:bg-[var(--button-hover)] active:scale-[0.98]">
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
