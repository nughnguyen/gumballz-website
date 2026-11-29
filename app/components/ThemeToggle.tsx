"use client";

import { useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
  // Lazy init reads the saved choice (the inline theme script in layout.tsx
  // already applied the matching class before paint, so no flash / mismatch).
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return true;
    try { return localStorage.getItem("gz-theme") !== "light"; } catch { return true; }
  });

  function toggle() {
    const next = !dark;
    setDark(next);
    try { localStorage.setItem("gz-theme", next ? "dark" : "light"); } catch { /* ignore */ }
    document.documentElement.classList.toggle("dark", next);
  }

  return (
    <button type="button" onClick={toggle} aria-label={dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"} title={dark ? "Giao diện sáng" : "Giao diện tối"} className="grid size-10 shrink-0 place-items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] shadow-[var(--elevation-card)] transition hover:bg-[var(--button-hover)] active:scale-[0.98]">
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
