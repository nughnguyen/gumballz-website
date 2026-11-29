"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * ClickEffects — hiệu ứng khi bấm chuột bất cứ đâu trên trang.
 *
 * Mỗi lần pointerdown (chuột trái): tại điểm bấm hiện 1 vòng tròn lan ra
 * (.fx-click-ring) + 4 tia sao 4 cánh bay chéo (.fx-click-spark), tự xóa
 * sau ~700ms. Nhẹ: thao tác DOM trực tiếp, KHÔNG setState mỗi lần click
 * (không re-render React), tối đa 30 node cùng lúc (chống spam click).
 *
 * - 1 layer fixed duy nhất, pointer-events:none → không chặn click thật.
 * - Tôn trọng prefers-reduced-motion: không gắn listener khi user bật
 *   giảm chuyển động (và tự bật/tắt lại khi hệ thống đổi).
 * - Bỏ qua click chuột phải, click vào ô nhập liệu (input/textarea/
 *   select/contenteditable — để khỏi rối khi đặt con trỏ gõ chữ), và
 *   mọi phần tử có [data-fx-off] (opt-out từng vùng, admin dùng sau).
 * - CSS nằm ở app/effects-draft.css (mục 4: .fx-click-layer /
 *   .fx-click-ring / .fx-click-spark); component này KHÔNG tự inject
 *   <style> — coordinator gộp CSS vào app/globals.css rồi gắn 1 dòng
 *   <ClickEffects /> vào shell (app/layout.tsx).
 *
 * Props (để admin bật/tắt/đổi màu sau này):
 * - enabled?: boolean — mặc định true; false thì không gắn listener.
 * - color?: string — màu vòng + tia sao (vd "#f59e0b"); mặc định theo
 *   --primary qua CSS var --fx-click (tự đổi sáng/tối).
 */

const SPARK_ANGLES = ["45deg", "135deg", "225deg", "315deg"];
const MAX_NODES = 30;
const CLEANUP_MS = 750;

export default function ClickEffects({
  enabled = true,
  color,
}: {
  enabled?: boolean;
  color?: string;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(false);

  // Theo dõi prefers-reduced-motion (chỉ chạy ở client).
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    if (typeof mq.addEventListener === "function") {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }
    mq.addListener(update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Gắn 1 listener pointerdown duy nhất cho toàn trang.
  useEffect(() => {
    if (!enabled || reduced) return;
    const layer = layerRef.current;
    if (!layer) return;

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return; // chỉ chuột trái / chạm chính
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest("input, textarea, select, [contenteditable='true'], [data-fx-off]")) return;

      // Chống spam click: quá nhiều node thì xóa node cũ nhất trước.
      while (layer.childElementCount >= MAX_NODES) {
        layer.firstElementChild?.remove();
      }

      const x = e.clientX;
      const y = e.clientY;

      const ring = document.createElement("span");
      ring.className = "fx-click-ring";
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      layer.appendChild(ring);

      const sparks: HTMLSpanElement[] = [];
      for (const angle of SPARK_ANGLES) {
        const spark = document.createElement("span");
        spark.className = "fx-click-spark";
        spark.style.left = `${x}px`;
        spark.style.top = `${y}px`;
        spark.style.setProperty("--fx-a", angle);
        layer.appendChild(spark);
        sparks.push(spark);
      }

      // Dọn sau khi animation chạy xong (ring .6s / spark .55s).
      window.setTimeout(() => {
        ring.remove();
        for (const s of sparks) s.remove();
      }, CLEANUP_MS);
    };

    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [enabled, reduced]);

  // Khi tắt (reduced-motion / enabled=false) thì không render layer.
  if (!enabled || reduced) return null;

  return (
    <div
      ref={layerRef}
      className="fx-click-layer"
      aria-hidden="true"
      style={color ? ({ "--fx-click": color } as CSSProperties) : undefined}
    />
  );
}
