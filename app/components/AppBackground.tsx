"use client";

import { useEffect, useRef } from "react";

/**
 * Nền toàn trang kiểu Chocode: 4 lớp cố định nằm dưới nội dung (z-0).
 * - .app-pattern: lưới chấm mờ, nhạt dần xuống dưới.
 * - .app-glow: 2 quầng sáng (xanh + tím) trôi chậm.
 * - .app-spotlight: lưới đốm xanh chỉ lộ rõ trong vòng tròn 240px quanh chuột
 *   (theo --spot-x/--spot-y, mờ dần khi chuột rời trang).
 * - Đốm phát sáng: vài chấm nhỏ có quầng sáng, nhấp nháy chậm.
 * Tôn trọng prefers-reduced-motion (xem globals.css).
 */
const GLOW_DOTS = [
  { left: "6%", top: "18%", size: 5, color: "#38bdf8", delay: "0s", dur: "5s" },
  { left: "88%", top: "12%", size: 4, color: "#7c3aed", delay: "1.2s", dur: "6s" },
  { left: "72%", top: "42%", size: 6, color: "#22d3ee", delay: "2.1s", dur: "5.5s" },
  { left: "14%", top: "58%", size: 4, color: "#818cf8", delay: "0.6s", dur: "6.5s" },
  { left: "92%", top: "68%", size: 5, color: "#38bdf8", delay: "1.8s", dur: "5s" },
  { left: "38%", top: "82%", size: 4, color: "#a78bfa", delay: "2.8s", dur: "7s" },
  { left: "58%", top: "8%", size: 3, color: "#22d3ee", delay: "3.4s", dur: "6s" },
  { left: "26%", top: "34%", size: 3, color: "#60a5fa", delay: "4s", dur: "5.5s" },
];

export default function AppBackground() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.setProperty("--spot-x", `${(e.clientX / window.innerWidth) * 100}%`);
        el.style.setProperty("--spot-y", `${(e.clientY / window.innerHeight) * 100}%`);
        el.style.setProperty("--spot-on", "1");
      });
    };
    const onLeave = () => {
      cancelAnimationFrame(raf);
      el.style.setProperty("--spot-on", "0");
    };
    document.documentElement.addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-0">
      <div className="app-pattern absolute inset-0" />
      <div className="app-glow absolute inset-0" />
      {GLOW_DOTS.map((d, i) => (
        <span
          key={i}
          className="app-glow-dot"
          style={{
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            background: d.color,
            boxShadow: `0 0 12px 3px ${d.color}`,
            animationDelay: d.delay,
            animationDuration: d.dur,
          }}
        />
      ))}
      <div className="app-spotlight absolute inset-0" />
    </div>
  );
}
