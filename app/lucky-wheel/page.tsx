"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Baloo_2 } from "next/font/google";
import { Gamepad2, Gift, Wallet } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { useLang, t, tf } from "@/app/components/language";

// Thiết kế theo file vòng quay user gửi (phong cách hồng/tím, font Baloo 2,
// bánh SVG + bóng đèn nhấp nháy, dialog trúng thưởng).
// LOGIC GIỮ NGUYÊN: giải thưởng/phí/số dư lấy từ server, kết quả quay do
// server quyết định (POST /api/lucky-wheel/spin), công thức góc hạ cánh
// (7 vòng + delta về đúng ô prize_index) giữ nguyên tuyệt đối — chỉ đổi
// thời gian/easing quay (6.8s -> 5.2s) cho khớp file thiết kế.
// Quản lý giải thưởng: trang /admin/lucky-wheel (thêm/bớt/sửa giải, phí,
// bật/tắt, xem lịch sử quay) — lưu vào bảng lucky_wheel_config.
const baloo = Baloo_2({ subsets: ["vietnamese", "latin"], weight: ["500", "700", "800"], variable: "--font-baloo" });
type Segment = { label: string; type: "wallet" | "account"; color: string };
type Result = { prize_type: "wallet" | "account"; prize_label: string; prize_amount?: number; prize_index: number; balance: number; game_account_delivery?: { username: string; password: string } };
type SpinHistory = { label: string; fee: number };
const money = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
/* Quay mượt theo file thiết kế: 5.2s, easing cubic-bezier(.12,.72,.08,1).
   CHỈ đổi easing/thời gian — công thức góc hạ cánh giữ nguyên tuyệt đối. */
const SPIN_DURATION_MS = 5200;
const SPIN_EASING = "cubic-bezier(.12,.72,.08,1)";
// Tọa độ SVG (viewBox 400x400, tâm 200,200) — y hệt file thiết kế.
const pt = (r: number, deg: number): [number, number] => {
  const a = (deg - 90) * Math.PI / 180;
  return [200 + r * Math.cos(a), 200 + r * Math.sin(a)];
};
const wedgePath = (index: number, total: number, radius = 162) => {
  const a = 360 / total, a0 = index * a, a1 = (index + 1) * a;
  const s = pt(radius, a0), e = pt(radius, a1);
  return `M200 200 L${s[0].toFixed(2)} ${s[1].toFixed(2)} A${radius} ${radius} 0 0 1 ${e[0].toFixed(2)} ${e[1].toFixed(2)} Z`;
};
export default function LuckyWheel() {
  const router = useRouter(); const lang = useLang();
  const wheelRef = useRef<SVGGElement>(null); const dialogRef = useRef<HTMLDialogElement>(null);
  const rotation = useRef(0);
  const [segments, setSegments] = useState<Segment[]>([]), [enabled, setEnabled] = useState(false), [cost, setCost] = useState(0), [loaded, setLoaded] = useState(false), [balance, setBalance] = useState<number | null>(null), [spinning, setSpinning] = useState(false), [result, setResult] = useState<Result | null>(null), [notice, setNotice] = useState("");
  const [history, setHistory] = useState<SpinHistory[]>([]);
  const slice = segments.length ? 360 / segments.length : 0;
  const manySegments = segments.length >= 7;
  // Bóng đèn quanh vành (24 bóng, không quay cùng bánh) — y hệt file thiết kế.
  const bulbs = useMemo(() => Array.from({ length: 24 }, (_, i) => pt(177, i * 15)), []);
  const winWedge = result && segments.length ? wedgePath(result.prize_index, segments.length) : undefined;
  const isWin = result && (result.prize_type === "account" || (result.prize_amount ?? 0) > 0);
  const notEnough = balance !== null && balance < cost;

  useEffect(() => {
    let active = true;
    void (async () => {
      const r = await fetch("/api/lucky-wheel", { cache: "no-store" });
      const d = await r.json();
      if (active && d.success) { setSegments(d.data.segments || []); setEnabled(d.data.is_enabled); setCost(Number(d.data.spin_cost_vnd) || 0); }
      if (active) setLoaded(true);
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        const w = await fetch("/api/wallet", { headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: "no-store" });
        const wd = await w.json();
        if (active && wd.success) setBalance(Number(wd.balance) || 0);
      }
    })();
    return () => { active = false; };
  }, []);

  // Mở dialog trúng thưởng khi có kết quả (sau khi quay xong).
  useEffect(() => {
    if (result && dialogRef.current && !dialogRef.current.open) dialogRef.current.showModal();
  }, [result]);

  async function spin() {
    setNotice(""); setResult(null);
    const { data } = await supabase.auth.getSession();
    if (!data.session) { router.push(`/login?next=${encodeURIComponent("/lucky-wheel")}`); return; }
    setSpinning(true);
    try {
      const response = await fetch("/api/lucky-wheel/spin", { method: "POST", headers: { Authorization: `Bearer ${data.session.access_token}` } });
      const d = await response.json();
      if (!response.ok || !d.success) { setNotice(d.error || t(lang, "wheel.errSpin")); setSpinning(false); return; }
      const n = segments.length || 1, slice = 360 / n, center = d.prize_index * slice + slice / 2, current = ((rotation.current % 360) + 360) % 360, delta = ((360 - center - current) % 360) + 360 * 7, target = rotation.current + delta, wheel = wheelRef.current;
      wheel?.style.setProperty("will-change", "transform");
      const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const animation = wheel?.animate([{ transform: `rotate(${rotation.current}deg)` }, { transform: `rotate(${target}deg)` }], { duration: reduceMotion ? 900 : SPIN_DURATION_MS, easing: reduceMotion ? "ease-out" : SPIN_EASING, fill: "forwards" });
      if (animation) await animation.finished;
      if (wheel) { wheel.style.transform = `rotate(${target}deg)`; animation?.cancel(); wheel.style.removeProperty("will-change"); }
      rotation.current = target;
      setResult(d as Result); setBalance(Number(d.balance) || 0);
      setHistory((h) => [{ label: String(d.prize_label || ""), fee: cost }, ...h].slice(0, 5));
      setSpinning(false);
    } catch { setNotice(t(lang, "wheel.errConn")); setSpinning(false); }
  }

  const spinLabel = spinning ? t(lang, "wheel.spinning") : !loaded ? t(lang, "wheel.loading") : !enabled ? t(lang, "wheel.closed") : notEnough ? t(lang, "wheel.insufficientBalance") : t(lang, "wheel.spinNow");

  return <main className={`lw ${baloo.variable} min-h-screen px-5 pb-20 pt-6 text-[var(--lw-text)] md:px-10`}>
    <style>{`
.lw{--lw-bg:#fbf3ff;--lw-bg2:#ffe6f3;--lw-card:#ffffff;--lw-text:#2a1650;--lw-mute:#7a6a9a;--lw-line:#ecdcf7;--lw-btn:#ff4f98;--lw-btnt:#ffffff;--lw-rim:#fff4d6;--lw-hub:#2a1650;--lw-glow:rgba(255,79,152,.28);background:radial-gradient(120% 80% at 50% 0%,var(--lw-bg2),var(--lw-bg) 60%);background-color:var(--lw-bg);font-family:var(--font-baloo),"Segoe UI",system-ui,sans-serif}
.dark .lw{--lw-bg:#140b2e;--lw-bg2:#2a0f45;--lw-card:#1f1342;--lw-text:#fff4fb;--lw-mute:#b8a6dc;--lw-line:#3a2866;--lw-btn:#ff5fa8;--lw-btnt:#2a0a1d;--lw-rim:#ffe9a8;--lw-hub:#fff4fb;--lw-glow:rgba(255,95,168,.35)}
.lw-stage{position:relative;display:grid;place-items:center}
.lw-stage::before{content:"";position:absolute;inset:6%;border-radius:50%;background:var(--lw-glow);filter:blur(48px)}
.lw-bulb{animation:lw-blink 1.4s steps(1) infinite}
.lw-bulb:nth-child(odd){animation-delay:.7s}
@keyframes lw-blink{50%{opacity:.35}}
.lw-seg text{font-weight:800;fill:#fff;paint-order:stroke;stroke:rgba(40,10,60,.35);stroke-width:3px;stroke-linejoin:round}
.lw-fact{background:var(--lw-card);border:1.5px solid var(--lw-line);border-radius:18px;padding:12px 16px}
.lw-spin{width:100%;border:0;border-radius:999px;padding:14px 20px;font:800 1.35rem var(--font-baloo),system-ui,sans-serif;background:var(--lw-btn);color:var(--lw-btnt);cursor:pointer;box-shadow:0 6px 0 rgba(120,20,70,.45);transition:transform .08s,box-shadow .08s}
.lw-spin:active:not(:disabled){transform:translateY(4px);box-shadow:0 2px 0 rgba(120,20,70,.45)}
.lw-spin:disabled{opacity:.55;cursor:not-allowed}
.lw-spin:focus-visible{outline:3px solid var(--lw-text);outline-offset:3px}
.lw-hist li{display:flex;justify-content:space-between;background:var(--lw-card);border:1.5px solid var(--lw-line);border-radius:12px;padding:7px 14px}
.lw-dialog{border:0;border-radius:28px;padding:30px 34px;text-align:center;background:var(--lw-card);color:var(--lw-text);font-family:inherit;box-shadow:0 20px 80px var(--lw-glow);max-width:340px}
.lw-dialog::backdrop{background:rgba(20,8,46,.6)}
.lw-dialog[open]{animation:lw-pop .35s cubic-bezier(.2,1.6,.4,1)}
@keyframes lw-pop{from{transform:scale(.7);opacity:0}}
.lw-dialog-close{border:0;border-radius:999px;padding:10px 28px;font:700 1.1rem var(--font-baloo),system-ui,sans-serif;background:var(--lw-btn);color:var(--lw-btnt);cursor:pointer}
.lw-prize{overflow:hidden;background:var(--lw-card);border:1.5px solid var(--lw-line);border-radius:18px}
.lw-prize-head{display:grid;place-items:center;height:64px;color:#fff}
.lw-prize-type{display:inline-block;border:1.5px solid var(--lw-line);border-radius:999px;padding:2px 10px;font-size:.78rem;font-weight:700;color:var(--lw-mute)}
@media (prefers-reduced-motion:reduce){.lw-bulb{animation:none}.lw-dialog[open]{animation:none}}
`}</style>
    <div className="mx-auto grid max-w-[1040px] items-center gap-9 lg:grid-cols-[1.15fr_1fr]">
      <section className="lw-stage" aria-label={t(lang, "wheel.title")}>
        <svg viewBox="0 0 400 400" role="img" aria-label={t(lang, "wheel.title")} className="relative w-full max-w-[520px] overflow-visible">
          <defs>
            <radialGradient id="lw-shine" cx="35%" cy="28%" r="75%"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></radialGradient>
            <linearGradient id="lw-rimg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff7dc" /><stop offset="1" stopColor="#ffc86b" /></linearGradient>
          </defs>
          <circle cx="200" cy="206" r="190" fill="rgba(30,5,50,.25)" />
          <circle cx="200" cy="200" r="190" fill="url(#lw-rimg)" />
          <g ref={wheelRef} style={{ transformOrigin: "200px 200px" }}>
            {segments.map((s, i) => {
              const a = 360 / segments.length, m = (i * a + (i + 1) * a) / 2;
              const fontSize = s.label.length > 12 ? 13 : s.label.length > 8 ? 14 : 17;
              return <g key={`${s.label}-${i}`} className="lw-seg">
                <path d={wedgePath(i, segments.length)} fill={s.color} stroke="#fff" strokeOpacity=".7" strokeWidth="2" />
                <text transform={`rotate(${m - 90} 200 200)`} x="352" y="205" textAnchor="end" fontSize={fontSize}>{s.label}</text>
              </g>;
            })}
            {winWedge && <path d={winWedge} fill="rgba(255,255,255,.34)" pointerEvents="none" />}
          </g>
          <g>{bulbs.map(([x, y], i) => <circle key={i} className="lw-bulb" cx={x.toFixed(1)} cy={y.toFixed(1)} r="4.5" fill="#ff4f98" />)}</g>
          <circle cx="200" cy="200" r="156" fill="url(#lw-shine)" pointerEvents="none" />
          <circle cx="200" cy="200" r="34" fill="var(--lw-hub)" />
          <circle cx="200" cy="200" r="26" fill="var(--lw-btn)" />
          <path d="M200 22 L184 -6 Q200 -18 216 -6 Z" transform="translate(0 20)" fill="var(--lw-hub)" stroke="var(--lw-rim)" strokeWidth="4" strokeLinejoin="round" />
        </svg>
      </section>

      <section>
        <h1 className="text-[clamp(2.1rem,5vw,3.2rem)] font-extrabold leading-[1.05]">{t(lang, "wheel.title")}</h1>
        <p className="mb-[22px] mt-[10px] max-w-[34ch] text-[1.05rem] leading-[1.4] text-[var(--lw-mute)]">{t(lang, "wheel.subtitle")}</p>
        <div className="mb-[18px] grid grid-cols-2 gap-3">
          <div className="lw-fact"><span className="block text-[.9rem] text-[var(--lw-mute)]">{t(lang, "wheel.costPerSpin")}</span><b className="text-[1.5rem] font-extrabold">{loaded ? money(cost) : t(lang, "wheel.loading")}</b></div>
          <div className="lw-fact"><span className="block text-[.9rem] text-[var(--lw-mute)]">{t(lang, "wheel.walletBalance")}</span><b className="flex items-center gap-1.5 text-[1.5rem] font-extrabold leading-tight"><Wallet size={20} className="shrink-0" />{balance === null ? t(lang, "wheel.loginToView") : money(balance)}</b></div>
        </div>
        <button id="lw-spin" type="button" onClick={() => void spin()} disabled={!loaded || !enabled || spinning || segments.length < 2 || notEnough} className="lw-spin">{spinLabel}</button>
        {notice && <p role="alert" className="mt-3 rounded-xl bg-[var(--error-bg)] p-3 text-sm font-medium text-[var(--error)]">{notice}</p>}
        <p className="mx-1 mt-3 text-[.88rem] leading-[1.4] text-[var(--lw-mute)]">{t(lang, "wheel.note")}</p>
        <h2 className="mb-2 mt-[22px] text-[1.1rem] font-bold">{t(lang, "wheel.recentSpins")}</h2>
        <ul className="lw-hist grid gap-[6px]">
          {history.length === 0
            ? <li className="justify-center text-[var(--lw-mute)]">{t(lang, "wheel.noSpinsYet")}</li>
            : history.map((h, i) => <li key={i}><span>{h.label}</span><span>−{money(h.fee)}</span></li>)}
        </ul>
      </section>
    </div>

    <section className="mx-auto mt-12 max-w-[1040px]">
      <h2 className="flex items-center gap-2 text-[1.25rem] font-extrabold"><Gift size={22} />{t(lang, "wheel.prizes")} ({segments.length})</h2>
      {segments.length > 0
        ? <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {segments.map((s, i) => <div key={`${s.label}-${i}`} className="lw-prize">
            <div className="lw-prize-head" style={{ background: `linear-gradient(135deg, ${s.color}, ${s.color})` }}>
              {s.type === "wallet" ? <Wallet size={28} /> : <Gamepad2 size={28} />}
            </div>
            <div className="p-3">
              <b className="block text-[.95rem] font-bold leading-snug">{s.label}</b>
              <span className="lw-prize-type mt-2">{s.type === "wallet" ? t(lang, "wheel.walletPrizeType") : t(lang, "wheel.accountPrizeType")}</span>
            </div>
          </div>)}
        </div>
        : <p className="mt-3 text-sm font-medium text-[var(--lw-mute)]">{loaded ? t(lang, "wheel.closed") : t(lang, "wheel.loading")}</p>}
    </section>

    <dialog ref={dialogRef} className="lw-dialog">
      <h3 className="text-[1rem] font-medium text-[var(--lw-mute)]">{result ? (isWin ? t(lang, "wheel.youWon") : t(lang, "wheel.soClose")) : ""}</h3>
      <p className="my-[6px] text-[2.2rem] font-extrabold leading-[1.1]">{result ? (isWin ? result.prize_label : t(lang, "wheel.betterLuck")) : ""}</p>
      {result && result.prize_type === "wallet" && (result.prize_amount ?? 0) > 0 && <p className="mb-[18px] text-sm font-medium text-[var(--lw-mute)]">{tf(lang, "wheel.walletPrize", { amount: money(result.prize_amount || 0) })}</p>}
      {result && result.game_account_delivery && <div className="mb-[18px] rounded-xl border border-[var(--lw-line)] bg-[var(--lw-bg)] p-3 text-left text-sm">
        <p><b>{t(lang, "wheel.accountLabel")}</b> <span className="break-all font-mono">{result.game_account_delivery.username}</span></p>
        <p className="mt-1"><b>{t(lang, "wheel.passwordLabel")}</b> <span className="break-all font-mono">{result.game_account_delivery.password}</span></p>
      </div>}
      <div className="flex flex-col items-center gap-2">
        <button type="button" className="lw-dialog-close" onClick={() => dialogRef.current?.close()}>{t(lang, "wheel.great")}</button>
        {result && isWin && <Link href="/account" className="text-sm font-bold text-[var(--lw-btn)] underline" onClick={() => dialogRef.current?.close()}>{t(lang, "wheel.viewWallet")}</Link>}
      </div>
    </dialog>
  </main>;
}
