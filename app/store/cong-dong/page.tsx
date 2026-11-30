"use client";
import Link from "next/link";
import CategoryNotice from "@/app/store/game-accounts/CategoryNotice";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Gamepad2, Search, Warehouse } from "lucide-react";
import { t, tf, useLang } from "@/app/components/language";

type Offer={id:string;slug:string;title:string;description:string;banner_image_url:string|null;price_vnd:number;stock_count:number};
const money=(n:number, lang: "vi"|"en")=>n===0?t(lang, "gameacc.free"):`${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
function pageNumbers(cur:number,totalPages:number):(number|string)[]{
 if(totalPages<=7)return Array.from({length:totalPages},(_,i)=>i+1);
 const set=new Set([1,2,totalPages-1,totalPages,cur-1,cur,cur+1].filter(n=>n>=1&&n<=totalPages));
 const arr=[...set].sort((a,b)=>a-b);const out:(number|string)[]=[];
 arr.forEach((n,i)=>{if(i>0&&n-arr[i-1]>1)out.push("…");out.push(n)});
 return out;
}
export default function CommunityAccounts(){
 const lang = useLang();
 const [items,setItems]=useState<Offer[]>([]),[query,setQuery]=useState(""),[page,setPage]=useState(1),[total,setTotal]=useState(0),[loading,setLoading]=useState(true);
 useEffect(()=>{let active=true;setLoading(true);fetch(`/api/game-accounts/offers?type=community&page=${page}&q=${encodeURIComponent(query)}`,{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active&&d.success){setItems(d.data||[]);setTotal(d.total||0)}}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[page,query]);
 function search(e:FormEvent){e.preventDefault();setPage(1)}
 function clearFilters(){setQuery("");setPage(1)}
 const pages=Math.max(1,Math.ceil(total/30));
 const start=total===0?0:(page-1)*30+1;
 const end=Math.min(total,page*30);
 // Số liệu thật tính từ mặt hàng đã tải: giá thấp nhất trong trang hiện tại.
 const minPrice = useMemo(() => items.length ? Math.min(...items.map((i) => i.price_vnd)) : null, [items]);
 const stockOnPage = useMemo(() => items.reduce((s, i) => s + (i.stock_count || 0), 0), [items]);
 return <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 md:px-10"><CategoryNotice type="community"/><div className="mx-auto max-w-7xl">
 {/* Tiêu đề: hộp highlight ôm sát chữ "CỘNG ĐỒNG". Đã đo bằng font thật
     Space Grotesk 700: dấu tiếng Việt xếp chồng (Ộ = O + mũ + móc trên,
     chấm dưới) cao gần hết em-box nên cách inline + box-decoration-clone
     (hộp theo line-box 1.12) luôn thò lên trên ~15px; cách inline-block
     với leading-none + pt 0.25em / pb 0.02em ôm đúng mực chữ (đo được thừa
     ~1px trên, ~3px dưới). */}
 {/* Hero kho acc: nền trời sao như acc-game, điểm nhấn ngọc lục (kho hàng)
     để phân biệt với 2 tab kia (acc-game xanh dương, túi mù xanh→tím);
     h1 và hộp highlight "CỘNG ĐỒNG" giữ nguyên tuyệt đối (xem comment đo ở trên). */}
 <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
   <span aria-hidden className="meteor" style={{ right: "24%", animationDelay: "1.1s" }} />
   <span aria-hidden className="meteor" style={{ right: "56%", animationDelay: "2.9s" }} />
   <span aria-hidden className="fx-star" style={{ top: "14%", right: "12%", fontSize: 13, animationDelay: ".3s" }} />
   <span aria-hidden className="fx-star" style={{ top: "68%", right: "30%", fontSize: 9, animationDelay: "1.2s" }} />
   <div aria-hidden className="absolute -right-16 -top-20 size-64 rounded-full bg-emerald-500/15 blur-3xl" />
   <div className="stagger relative grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">
   <div>
   <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]">Community accounts <span className="text-white/60">/</span> Game accounts</p><h1 className="mt-5 text-balance text-4xl font-black uppercase leading-[1.12] tracking-[-.05em] text-[var(--foreground)] sm:text-5xl md:text-6xl">{t(lang, "gameacc.community.title")} <span className="inline-block bg-[var(--primary)] px-2 pb-[0.02em] pt-[0.25em] leading-none text-white">{t(lang, "gameacc.community.titleHi")}</span></h1><p className="mt-4 max-w-2xl text-sm font-semibold leading-6 text-[var(--muted)] sm:text-base">{t(lang, "gameacc.community.sub")}</p>
   {/* Dải số liệu kho: tổng mặt hàng, acc còn trong trang, giá thấp nhất — đều từ dữ liệu thật. */}
   <dl className="mt-6 flex flex-wrap gap-3">
     <div className="fx-lift rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-[var(--elevation-card)]"><dt className="flex items-center gap-1.5 text-xs font-bold text-[var(--muted)]"><Warehouse size={14}/> {t(lang, "gameacc.community.totalItems")}</dt><dd className="mt-0.5 text-xl font-black tabular-nums text-[var(--primary)]">{loading ? "…" : total}</dd></div>
     <div className="fx-lift rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-[var(--elevation-card)]"><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.community.stockPage")}</dt><dd className="mt-0.5 text-xl font-black tabular-nums text-[var(--primary)]">{loading ? "…" : stockOnPage}</dd></div>
     <div className="fx-lift rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-[var(--elevation-card)]"><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.community.fromPrice")}</dt><dd className="mt-0.5 text-xl font-black tabular-nums text-[var(--primary)]">{loading ? "…" : minPrice === null ? "—" : `${money(minPrice, lang)} ${t(lang, "gameacc.community.perAcc")}`}</dd></div>
   </dl>
   </div>
   <div aria-hidden className="relative hidden h-44 w-52 lg:block">
     <div className="fx-lift absolute right-2 top-0 grid size-28 place-items-center rounded-3xl bg-gradient-to-br from-[#00B4D8] to-[#0077B6] text-white shadow-[var(--elevation-card-hover)] ring-1 ring-white/30"><Warehouse size={52} /></div>
     <div className="absolute bottom-4 left-0 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 shadow-[var(--elevation-card)]" style={{ animation: "hero-fade .6s .2s ease both" }}><p className="text-[11px] font-bold text-[var(--muted)]">{t(lang, "gameacc.community.stockLeft")}</p><p className="text-base font-black tabular-nums text-[var(--primary)]">{loading ? "…" : tf(lang, "gameacc.community.accsN", { n: stockOnPage })}</p></div>
   </div>
   </div>
 </header>
 <form onSubmit={search} role="search" className="mt-7 flex gap-3"><label className="relative min-w-0 flex-1"><span className="sr-only">{t(lang, "gameacc.community.searchSr")}</span><Search className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true"/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} className="chocode-field w-full pl-10" placeholder={t(lang, "gameacc.community.searchPh")}/></label><button type="submit" aria-label={t(lang, "gameacc.community.search")} className="chocode-btn fx-press"><Search size={18}/><span className="hidden sm:inline">{t(lang, "gameacc.community.search")}</span></button></form>
 <div className="mt-8 flex items-center justify-between gap-3"><p className="text-sm tabular-nums text-[var(--muted)]">{loading?t(lang, "gameacc.community.loading"):total===0?t(lang, "gameacc.community.none"):tf(lang, "gameacc.community.showing", { a: start, b: end, n: total })}</p></div>
 {loading?<div className="mt-6 flex flex-col gap-3" role="status" aria-label={t(lang, "gameacc.community.loading")}>{Array.from({length:4},(_,i)=><div key={i} className="chocode-card flex gap-4 p-4"><div className="aspect-[16/10] w-44 shrink-0 animate-pulse rounded-xl bg-[var(--skeleton)]"/><div className="flex-1 py-1"><div className="h-5 w-40 animate-pulse rounded-lg bg-[var(--skeleton)]"/><div className="mt-2 h-4 w-full animate-pulse rounded-lg bg-[var(--skeleton)]"/><div className="mt-2 h-4 w-2/3 animate-pulse rounded-lg bg-[var(--skeleton)]"/></div></div>)}</div>
 :items.length?<div className="stagger mt-6 flex flex-col gap-3">{items.map(item=><article key={item.id} className="chocode-card group relative flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
   {/* Hàng kho: ảnh trái, thông tin giữa, giá + nút phải — khác lưới thẻ 2 trang kia. */}
   <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-xl bg-[var(--secondary)] sm:w-44">{item.banner_image_url?<img src={item.banner_image_url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none"/>:<span className="absolute inset-0 grid place-items-center text-[var(--muted)]"><Gamepad2 size={24} aria-hidden="true"/></span>}<span className="absolute left-2 top-2 inline-flex h-6 max-w-[calc(100%-1rem)] items-center truncate rounded-lg bg-[var(--surface)] px-2 text-xs font-medium text-[var(--foreground)] shadow-[var(--elevation-card)]">{tf(lang, "gameacc.community.badge", { n: item.stock_count })}</span></div>
   <div className="min-w-0 flex-1"><h2 className="text-base font-black text-[var(--foreground)]"><Link href={`/store/cong-dong/${item.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:underline focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus">{item.title}</Link></h2><p className="mt-1 line-clamp-2 text-sm leading-6 text-[var(--muted)]">{item.description}</p><p className="mt-2 text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.community.stockPre")} <b className="text-[var(--primary)]">{tf(lang, "gameacc.community.accsN", { n: item.stock_count })}</b> {t(lang, "gameacc.community.stockSuf")}</p></div>
   <div className="relative z-10 flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center"><b className="text-xl font-black tabular-nums text-[var(--primary)]">{money(item.price_vnd, lang)} <span className="text-xs font-medium text-[var(--muted)]">{t(lang, "gameacc.community.perAcc")}</span></b><Link className="chocode-btn-secondary fx-press" href={`/store/cong-dong/${item.slug}`}>{t(lang, "gameacc.community.detail")} <ArrowRight size={15}/></Link></div></article>)}</div>
 :<div className="chocode-card mt-6 flex flex-col items-center justify-center px-6 py-10 text-center"><div className="mb-4 grid size-12 place-items-center rounded-xl bg-[var(--background)] text-[var(--muted)]"><Gamepad2 className="size-6" aria-hidden="true"/></div><h2 className="mb-1 text-base font-semibold text-[var(--foreground)]">{t(lang, "gameacc.community.emptyTitle")}</h2><p className="mb-4 max-w-[45ch] text-sm text-[var(--muted)]">{t(lang, "gameacc.community.emptyHint")}</p>{query&&<button type="button" onClick={clearFilters} className="chocode-btn-secondary fx-press">{t(lang, "gameacc.community.clearFilters")}</button>}</div>}
 {pages>1&&<nav aria-label={t(lang, "gameacc.community.pagination")} className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row"><p className="text-sm tabular-nums text-[var(--muted)]">{tf(lang, "gameacc.community.showing", { a: start, b: end, n: total })}</p><div className="flex max-w-full flex-wrap items-center justify-center gap-1.5"><button disabled={page<=1} onClick={()=>setPage(n=>Math.max(1,n-1))} className="chocode-btn-secondary fx-press"><ChevronLeft size={14} aria-hidden="true"/><span>{t(lang, "gameacc.community.prevPage")}</span></button>{pageNumbers(page,pages).map((n,i)=>typeof n==="number"?<button key={n} type="button" onClick={()=>setPage(n)} aria-current={page===n?"page":undefined} className={`grid size-8 cursor-pointer place-items-center rounded-lg text-xs font-medium tabular-nums outline-none transition-colors ${page===n?"bg-[var(--secondary)] text-[var(--foreground)]":"text-[var(--muted)] hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]"}`}>{n}</button>:<span key={`gap-${i}`} className="grid size-8 place-items-center text-xs text-[var(--muted)]" aria-hidden="true">{n}</span>)}<button disabled={page>=pages} onClick={()=>setPage(n=>Math.min(pages,n+1))} className="chocode-btn-secondary fx-press"><span>{t(lang, "gameacc.community.nextPage")}</span><ChevronRight size={14} aria-hidden="true"/></button></div></nav>}</div></main>
}
