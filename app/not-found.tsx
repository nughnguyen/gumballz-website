"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gamepad2, Home } from "lucide-react";
import { T } from "./components/language";

// Trang lỗi 404: cảnh SVG động theo mẫu Uiverse "yellow-fish-97" — bầu trời
// xanh (#5d89af/#709abf/#b3dcdf/trắng), mây trôi ngang, xe nhỏ nhún nhẹ trên
// đường với vạch đường trượt. Giữ nội dung tiếng Việt hiện có: tiêu đề, chip
// hiện đường dẫn vừa truy cập (usePathname), 2 nút về trang chủ / xem acc
// game. Tôn trọng prefers-reduced-motion: tắt hết animation khi user bật.
// LƯU Ý: các đám mây phải viết inline trong component này (không tách
// component con) thì styled-jsx mới scope được class + animation cho chúng.
export default function NotFound() {
  const pathname = usePathname();
  const cloudShapes = (
    <>
      <ellipse cx="-48" cy="6" rx="38" ry="18" />
      <ellipse cx="0" cy="-8" rx="46" ry="22" />
      <ellipse cx="48" cy="4" rx="40" ry="19" />
      <rect x="-82" y="-4" width="164" height="24" rx="12" />
    </>
  );
  return (
    <main className="px-4 py-10 sm:px-6">
      <section className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card)]">
        <div className="flex items-center gap-3 px-6 pt-6 sm:px-10">
          <Link href="/" className="flex items-center gap-3">
            <Image src="/logo.png" alt="GumballZ Hub" width={48} height={48} priority className="size-12 select-none rounded-2xl bg-white/95 p-1 shadow-lg" />
            <span className="text-lg font-black tracking-tight text-[var(--foreground)]">
              GUMBALLZ <span className="text-[#0096C7] dark:text-[#90E0EF]">HUB</span>
            </span>
          </Link>
        </div>

        {/* Cảnh động: trời xanh, mây trôi, xe chạy trên đường */}
        <div className="px-6 pt-6 sm:px-10" aria-hidden="true">
          <div className="overflow-hidden rounded-2xl">
            <svg viewBox="0 0 1000 420" className="block h-auto w-full" role="img" aria-label="Xe chạy trên đường dưới bầu trời xanh">
              <rect width="1000" height="420" fill="#5d89af" />
              {/* Mặt trời */}
              <g className="nf-anim nf-sun">
                <circle cx="845" cy="72" r="58" fill="#ffffff" opacity="0.25" />
                <circle cx="845" cy="72" r="38" fill="#ffffff" opacity="0.95" />
              </g>
              {/* Mây trôi ngang */}
              <g transform="translate(170,78)"><g className="nf-anim nf-cloud-1" fill="#ffffff" stroke="#b3dcdf" strokeWidth={2}>{cloudShapes}</g></g>
              <g transform="translate(680,52)"><g className="nf-anim nf-cloud-2" fill="#ffffff" stroke="#b3dcdf" strokeWidth={2}>{cloudShapes}</g></g>
              <g transform="translate(380,128)"><g className="nf-anim nf-cloud-3" fill="#ffffff" stroke="#b3dcdf" strokeWidth={2}>{cloudShapes}</g></g>
              <g transform="translate(850,168) scale(0.7)"><g className="nf-anim nf-cloud-4" fill="#ffffff" stroke="#b3dcdf" strokeWidth={2}>{cloudShapes}</g></g>
              <g transform="translate(90,180) scale(0.6)"><g className="nf-anim nf-cloud-5" fill="#ffffff" stroke="#b3dcdf" strokeWidth={2}>{cloudShapes}</g></g>
              {/* Đồi xa */}
              <path d="M0,308 Q220,248 460,296 T1000,288 V420 H0 Z" fill="#709abf" />
              <path d="M0,338 Q300,292 620,330 T1000,326 V420 H0 Z" fill="#b3dcdf" opacity="0.55" />
              {/* Đường */}
              <rect x="0" y="348" width="1000" height="72" fill="#3d5a76" />
              <rect x="0" y="348" width="1000" height="4" fill="#2f4a63" />
              {/* Gờ giảm tốc trôi ngang */}
              <g transform="translate(0,352)">
                <g className="nf-anim nf-bumps" fill="#2f4a63">
                  <rect x="150" y="0" width="70" height="8" rx="4" />
                  <rect x="520" y="0" width="70" height="8" rx="4" />
                  <rect x="830" y="0" width="70" height="8" rx="4" />
                </g>
              </g>
              {/* Vạch đường trượt */}
              <g transform="translate(0,382)">
                <g className="nf-anim nf-tracks" fill="#ffffff" opacity="0.85">
                  <rect x="-50" y="0" width="60" height="6" rx="3" />
                  <rect x="50" y="0" width="60" height="6" rx="3" />
                  <rect x="150" y="0" width="60" height="6" rx="3" />
                  <rect x="250" y="0" width="60" height="6" rx="3" />
                  <rect x="350" y="0" width="60" height="6" rx="3" />
                  <rect x="450" y="0" width="60" height="6" rx="3" />
                  <rect x="550" y="0" width="60" height="6" rx="3" />
                  <rect x="650" y="0" width="60" height="6" rx="3" />
                  <rect x="750" y="0" width="60" height="6" rx="3" />
                  <rect x="850" y="0" width="60" height="6" rx="3" />
                  <rect x="950" y="0" width="60" height="6" rx="3" />
                </g>
              </g>
              {/* Xe nhỏ */}
              <g transform="translate(430,300)">
                <ellipse cx="70" cy="50" rx="72" ry="5" fill="#000000" opacity="0.12" />
                <g className="nf-anim nf-car">
                  <rect x="30" y="-24" width="62" height="26" rx="10" fill="#CAF0F8" />
                  <rect x="36" y="-19" width="24" height="16" rx="4" fill="#0077B6" />
                  <rect x="64" y="-19" width="22" height="16" rx="4" fill="#0077B6" />
                  <rect x="0" y="0" width="140" height="34" rx="12" fill="#0077B6" />
                  <circle cx="136" cy="12" r="4" fill="#ffffff" />
                  <circle cx="32" cy="34" r="13" fill="#03045E" />
                  <circle cx="32" cy="34" r="5" fill="#ffffff" />
                  <circle cx="108" cy="34" r="13" fill="#03045E" />
                  <circle cx="108" cy="34" r="5" fill="#ffffff" />
                </g>
              </g>
            </svg>
          </div>
        </div>

        <div className="flex flex-col items-center px-6 pb-12 pt-8 text-center sm:px-10">
          <p className="bg-[linear-gradient(120deg,#023E8A,#0077B6_45%,#00B4D8)] bg-clip-text text-[clamp(6rem,22vw,11rem)] font-black leading-none tracking-tight text-transparent dark:bg-[linear-gradient(120deg,#ADE8F4,#48CAE4_45%,#00B4D8)]">
            404
          </p>
          <h1 className="mt-2 text-2xl font-black tracking-tight text-[var(--foreground)] sm:text-3xl">
            <T k="chrome.notFound.title" />
          </h1>
          <p className="mt-3 max-w-md text-sm font-medium leading-6 text-[var(--muted)]">
            <T k="chrome.notFound.body" />
          </p>
          <p className="mt-5 inline-flex max-w-full items-center gap-2 truncate rounded-full border border-dashed border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2 font-mono text-sm font-semibold text-[var(--foreground)] shadow-sm">
            <T k="chrome.notFound.pathBefore" />
            <span className="max-w-[52vw] truncate text-[#0077B6] dark:text-[#48CAE4]">{pathname}</span>
            <T k="chrome.notFound.pathAfter" />
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/" className="neo-button h-12 px-6">
              <Home size={17} /> <T k="chrome.sidebar.home" />
            </Link>
            <Link href="/game-accounts" className="neo-button-secondary h-12 px-6">
              <Gamepad2 size={17} /> <T k="chrome.footer.viewGameAccounts" />
            </Link>
          </div>
        </div>
      </section>
      <style jsx>{`
        .nf-cloud-1, .nf-cloud-2, .nf-cloud-3, .nf-cloud-4, .nf-cloud-5 { fill: #ffffff; stroke: #b3dcdf; stroke-width: 2; }
        .nf-cloud-1 { animation: nf-cloud-drift 15s linear infinite; animation-delay: -5s; }
        .nf-cloud-2 { animation: nf-cloud-drift 25s linear infinite; animation-delay: -12s; }
        .nf-cloud-3 { animation: nf-cloud-drift 20s linear infinite; animation-delay: -8s; }
        .nf-cloud-4 { animation: nf-float 4s linear infinite; }
        .nf-cloud-5 { animation: nf-float 8s linear infinite; }
        .nf-sun { animation: nf-pulse 3s ease-in-out infinite; transform-origin: 845px 72px; }
        .nf-tracks { animation: nf-slide 650ms linear infinite; }
        .nf-bumps { animation: nf-land 10000ms linear infinite; animation-delay: -4s; }
        .nf-car { animation: nf-jig 0.35s linear infinite; }
        @keyframes nf-pulse { 0%, 100% { opacity: 0.7; } 50% { opacity: 1; } }
        @keyframes nf-cloud-drift { 0% { transform: translateX(-1000px) translateY(3px); } 100% { transform: translateX(1000px) translateY(0); } }
        @keyframes nf-float { 0% { transform: translateY(0px) translateX(0); } 50% { transform: translateY(8px) translateX(5px); } 100% { transform: translateY(0px) translateX(0); } }
        @keyframes nf-slide { from { transform: translateX(0px); } to { transform: translateX(100px); } }
        @keyframes nf-land { from { transform: translateX(0); } to { transform: translateX(1000px); } }
        @keyframes nf-jig { 0% { transform: translateY(0px); } 50% { transform: translateY(1px); } 100% { transform: translateY(0px); } }
        @media (prefers-reduced-motion: reduce) {
          .nf-anim { animation: none !important; }
        }
      `}</style>
    </main>
  );
}
