"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Gamepad2 } from "lucide-react";
import { fetchCmsSettings, type CmsGameType } from "@/app/lib/cms";

type Category={id:string;slug:string;title:string;description:string;cover_image_url:string|null;game:"free_fire"|"lien_quan"};
type Offer={id:string;slug:string;title:string;description:string;banner_image_url:string|null;price_vnd:number;stock_count:number|null};

// Loại game THẬT — chỉ 2 giá trị mà API /api/external-accounts/categories
// trả về (cột game của bảng external_game_account_categories, xem type
// Category ở trên): free_fire (Free Fire) và lien_quan (Liên Quân). Loại
// nào chưa có danh mục trong dữ liệu thì không hiện trong bộ chọn.
const GAME_LABELS: Record<string, string> = { free_fire: "Free Fire", lien_quan: "Liên Quân" };
const gameLabel = (game: string, cmsTypes: CmsGameType[]) =>
  cmsTypes.find((t) => t.id === game)?.label || GAME_LABELS[game] || game;

export default function IndividualAccountShop(){
  const [items,setItems]=useState<Category[]>([]);const [offers,setOffers]=useState<Offer[]>([]);const [loading,setLoading]=useState(true);
  const [gameFilter,setGameFilter]=useState<string>("all");
  const [cmsGameTypes,setCmsGameTypes]=useState<CmsGameType[]>([]);
  useEffect(()=>{Promise.all([fetch("/api/external-accounts/categories",{cache:"no-store"}).then(r=>r.json()),fetch("/api/game-accounts/offers?type=individual&page=1",{cache:"no-store"}).then(r=>r.json()),fetchCmsSettings(["cms_game_accounts"])]).then(([c,o,cms])=>{if(c.success)setItems(c.data||[]);if(o.success)setOffers(o.data||[]);const raw=cms["cms_game_accounts"] as {gameTypes?:unknown}|undefined;if(raw&&Array.isArray(raw.gameTypes))setCmsGameTypes(raw.gameTypes as CmsGameType[])}).finally(()=>setLoading(false))},[]);
  // Loại game có dữ liệu thật, theo thứ tự CMS (nếu admin đã lưu) rồi tới
  // loại chưa có trong CMS theo thứ tự xuất hiện trong dữ liệu; loại bị
  // CMS ẩn (visible=false) thì không hiện. Loại chỉ có trong CMS mà không
  // có dữ liệu thật thì không hiện.
  const visibleGames = useMemo(() => {
    const real: string[] = [];
    for (const item of items) if (!real.includes(item.game)) real.push(item.game);
    const cmsOrder = cmsGameTypes.map((t) => t.id);
    const ordered = [...real].sort((a, b) => {
      const ia = cmsOrder.indexOf(a); const ib = cmsOrder.indexOf(b);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    return ordered.filter((g) => cmsGameTypes.find((t) => t.id === g)?.visible !== false);
  }, [items, cmsGameTypes]);
  const shownItems = gameFilter === "all" ? items : items.filter((item) => item.game === gameFilter);
  return <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 md:px-10"><div className="mx-auto max-w-7xl"><Link href="/store" className="text-sm font-black text-[var(--primary)]">← Cửa hàng</Link><header className="mt-5 rounded-3xl bg-[var(--surface)] p-7"><p className="text-xs font-black tracking-widest text-[var(--primary)]">ACC GAME</p><h1 className="mt-2 text-4xl font-black text-[var(--primary)]">Tài khoản riêng</h1><p className="mt-2 text-sm text-[var(--muted)]">Chọn danh mục tài khoản để xem các acc đang được mở bán.</p></header>{loading?<p className="mt-8 text-center font-bold">Đang tải danh mục…</p>:<>{visibleGames.length>0&&<div className="mt-7 flex flex-wrap items-center gap-2" role="group" aria-label="Chọn loại game"><span className="text-sm font-black text-[var(--foreground)]">Loại game:</span><button type="button" onClick={()=>setGameFilter("all")} aria-pressed={gameFilter==="all"} className={`min-h-9 rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors ${gameFilter==="all"?"bg-[var(--primary)] text-white shadow-[var(--elevation-card)]":"bg-[var(--surface)] text-[var(--foreground)]/70 hover:bg-[var(--item-hover)]"}`}>Tất cả</button>{visibleGames.map((g)=>(<button key={g} type="button" onClick={()=>setGameFilter(g)} aria-pressed={gameFilter===g} className={`min-h-9 rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors ${gameFilter===g?"bg-[var(--primary)] text-white shadow-[var(--elevation-card)]":"bg-[var(--surface)] text-[var(--foreground)]/70 hover:bg-[var(--item-hover)]"}`}>{gameLabel(g,cmsGameTypes)}</button>))}</div>}{items.length>0&&<section><h2 className="mt-7 text-2xl font-black text-[var(--primary)]">Danh mục tài khoản</h2>{shownItems.length>0?<div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{shownItems.map(item=><Link key={item.id} href={`/store/acc-game/nguon/${item.slug}`} className="neo-card overflow-hidden bg-[var(--surface)]"><div className="aspect-[16/9] bg-[var(--background)]">{item.cover_image_url?<img src={item.cover_image_url} alt={item.title} className="size-full object-cover"/>:<div className="grid size-full place-items-center"><Gamepad2 size={44} className="text-[var(--primary)]"/></div>}</div><div className="p-5"><span className="rounded-full bg-[var(--primary-light)] px-3 py-1 text-[10px] font-black uppercase tracking-wide text-[var(--primary)]">{item.game==="lien_quan"?"Liên Quân":"Free Fire"}</span><h2 className="mt-2 text-xl font-black text-[var(--primary)]">{item.title}</h2><p className="mt-2 line-clamp-3 min-h-12 text-sm leading-6 text-[var(--muted)]">{item.description}</p><span className="mt-4 inline-flex items-center gap-2 text-sm font-black text-[var(--primary)]">Xem tài khoản <ArrowRight size={16}/></span></div></Link>)}</div>:<p className="mt-4 rounded-2xl bg-[var(--surface)] p-6 text-center text-sm font-bold text-[var(--muted)]">Không có danh mục tài khoản cho loại game này.</p>}</section>}{offers.length>0&&<section><h2 className="mt-9 text-2xl font-black text-[var(--primary)]">Tài khoản đăng bán riêng</h2><div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{offers.map(item=><article key={item.id} className="neo-card overflow-hidden bg-[var(--surface)]"><div className="aspect-[16/9] bg-[var(--background)]">{item.banner_image_url&&<img src={item.banner_image_url} alt={item.title} className="size-full object-cover"/>}</div><div className="p-5"><h2 className="text-xl font-black">{item.title}</h2><p className="mt-2 line-clamp-3 text-sm text-[var(--muted)]">{item.description}</p><div className="mt-4 flex items-center justify-between"><b>{new Intl.NumberFormat("vi-VN").format(item.price_vnd)} ₫</b><Link className="neo-button-secondary" href={`/store/acc-game/${item.slug}`}>Xem chi tiết <ArrowRight size={15}/></Link></div></div></article>)}</div></section>}{!items.length&&!offers.length&&<p className="mt-7 rounded-2xl bg-[var(--surface)] p-9 text-center font-bold">Chưa có danh mục tài khoản nào.</p>}</>}</div></main>;
}
