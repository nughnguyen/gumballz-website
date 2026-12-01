"use client";
import Link from "next/link";
import CategoryNotice from "@/app/store/game-accounts/CategoryNotice";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ChevronLeft, ChevronRight, Gamepad2, Search, Warehouse } from "lucide-react";
import { t, tf, useLang, type Lang } from "@/app/components/language";

type Offer={id:string;slug:string;title:string;description:string;banner_image_url:string|null;price_vnd:number;stock_count:number};
type SortId="newest"|"price_asc"|"price_desc";
const money=(n:number, lang: "vi"|"en")=>n===0?t(lang, "gameacc.free"):`${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
/* Ô select sắp xếp — y hệt class select của StoreCatalog. */
const selectClass="h-11 w-full cursor-pointer rounded-xl border border-border-strong bg-surface px-3.5 text-base text-foreground outline-none transition-shadow placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm";
/* Thẻ lưới — y hệt cardClass của StoreCatalog (grid card, không phải hàng ngang cũ). */
const cardClass="rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]";
const sortOptions:{id:SortId}[]=[{id:"newest"},{id:"price_asc"},{id:"price_desc"}];
function sortLabel(lang:Lang,id:SortId):string{
  if(id==="price_asc")return t(lang,"home.sortPriceAsc");
  if(id==="price_desc")return t(lang,"home.sortPriceDesc");
  return t(lang,"home.sortNewest");
}
function pageNumbers(cur:number,totalPages:number):(number|string)[]{
 if(totalPages<=7)return Array.from({length:totalPages},(_,i)=>i+1);
 const set=new Set([1,2,totalPages-1,totalPages,cur-1,cur,cur+1].filter(n=>n>=1&&n<=totalPages));
 const arr=[...set].sort((a,b)=>a-b);const out:(number|string)[]=[];
 arr.forEach((n,i)=>{if(i>0&&n-arr[i-1]>1)out.push("…");out.push(n)});
 return out;
}
function CommunityAccounts(){
 const lang = useLang();
 const router=useRouter();
 const params=useSearchParams();
 const initialQ=params.get("q")||"";
 const initialSort=(params.get("sort")==="price_asc"||params.get("sort")==="price_desc"?params.get("sort"):"newest") as SortId;
 const [items,setItems]=useState<Offer[]>([]),[query,setQuery]=useState(initialQ),[debounced,setDebounced]=useState(initialQ),[sort,setSort]=useState<SortId>(initialSort),[page,setPage]=useState(1),[total,setTotal]=useState(0),[loading,setLoading]=useState(true);
 /* Tìm kiếm trực tiếp kiểu store: gõ xong chờ 300ms mới gọi API (trước đây
    gọi lại mỗi lần gõ phím), về trang 1 mỗi khi từ khóa đổi. */
 useEffect(()=>{const timer=window.setTimeout(()=>{setDebounced(query);setPage(1)},300);return()=>window.clearTimeout(timer)},[query]);
 /* Đồng bộ ?q= & ?sort= lên URL như store (router.replace, không cuộn). */
 useEffect(()=>{
   const next=new URLSearchParams();
   if(debounced.trim())next.set("q",debounced.trim());
   if(sort!=="newest")next.set("sort",sort);
   const nextStr=next.toString();
   if(nextStr!==params.toString())router.replace(`/store/cong-dong${nextStr?`?${nextStr}`:""}`,{scroll:false});
 },[debounced,sort,params,router]);
 useEffect(()=>{
   let active=true;setLoading(true);
   const qs=new URLSearchParams({type:"community",page:String(page)});
   if(debounced.trim())qs.set("q",debounced.trim());
   if(sort!=="newest")qs.set("sort",sort);
   fetch(`/api/game-accounts/offers?${qs}`,{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active&&d.success){setItems(d.data||[]);setTotal(d.total||0)}}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}
 },[page,debounced,sort]);
 function clearFilters(){setQuery("");setDebounced("");setSort("newest");setPage(1)}
 const filtersActive=query.trim()!==""||sort!=="newest";
 const pages=Math.max(1,Math.ceil(total/30));
 const start=total===0?0:(page-1)*30+1;
 const end=Math.min(total,page*30);
 // Số liệu thật tính từ mặt hàng đã tải: giá thấp nhất trong trang hiện tại.
 const minPrice = useMemo(() => items.length ? Math.min(...items.map((i) => i.price_vnd)) : null, [items]);
 const stockOnPage = useMemo(() => items.reduce((s, i) => s + (i.stock_count || 0), 0), [items]);
 return <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 md:px-10"><CategoryNotice type="community"/><div className="mx-auto max-w-7xl">
 {/* Hero kho acc: nền trời sao như acc-game, điểm nhấn ngọc lục (kho hàng)
     để phân biệt với 2 tab kia (acc-game xanh dương, túi mù xanh→tím).
     Hộp highlight "CỘNG ĐỒNG" giữ nguyên cách đo đã chốt: inline-block với
     leading-none + pt 0.25em / pb 0.02em ôm đúng mực chữ (dấu tiếng Việt
     xếp chồng cao gần hết em-box, cách inline + box-decoration-clone luôn
     thò lên trên ~15px). Hero làm gọn hơn bản cũ: padding + chữ + chip
     số liệu đều thu nhỏ một nấc, giữ nguyên 3 số liệu thật. */}
 <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
   <span aria-hidden className="meteor" style={{ right: "24%", animationDelay: "1.1s" }} />
   <span aria-hidden className="meteor" style={{ right: "56%", animationDelay: "2.9s" }} />
   <span aria-hidden className="fx-star" style={{ top: "14%", right: "12%", fontSize: 13, animationDelay: ".3s" }} />
   <span aria-hidden className="fx-star" style={{ top: "68%", right: "30%", fontSize: 9, animationDelay: "1.2s" }} />
   <div aria-hidden className="absolute -right-16 -top-20 size-64 rounded-full bg-emerald-500/15 blur-3xl" />
   <div className="stagger relative grid gap-5 p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-10">
   <div>
   <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]">Community accounts <span className="text-white/60">/</span> Game accounts</p><h1 className="mt-4 text-balance text-3xl font-black uppercase leading-[1.12] tracking-[-.05em] text-[var(--foreground)] sm:text-4xl md:text-5xl">{t(lang, "gameacc.community.title")} <span className="inline-block bg-[var(--primary)] px-2 pb-[0.02em] pt-[0.25em] leading-none text-white">{t(lang, "gameacc.community.titleHi")}</span></h1><p className="mt-3 max-w-2xl text-sm font-semibold leading-6 text-[var(--muted)] sm:text-base">{t(lang, "gameacc.community.sub")}</p>
   {/* Dải số liệu kho: tổng mặt hàng, acc còn trong trang, giá thấp nhất — đều từ dữ liệu thật. */}
   <dl className="mt-5 flex flex-wrap gap-2.5">
     <div className="fx-lift rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 shadow-[var(--elevation-card)]"><dt className="flex items-center gap-1.5 text-xs font-bold text-[var(--muted)]"><Warehouse size={14}/> {t(lang, "gameacc.community.totalItems")}</dt><dd className="mt-0.5 text-lg font-black tabular-nums text-[var(--primary)]">{loading ? "…" : total}</dd></div>
     <div className="fx-lift rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 shadow-[var(--elevation-card)]"><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.community.stockPage")}</dt><dd className="mt-0.5 text-lg font-black tabular-nums text-[var(--primary)]">{loading ? "…" : stockOnPage}</dd></div>
     <div className="fx-lift rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 shadow-[var(--elevation-card)]"><dt className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.community.fromPrice")}</dt><dd className="mt-0.5 text-lg font-black tabular-nums text-[var(--primary)]">{loading ? "…" : minPrice === null ? "—" : `${money(minPrice, lang)} ${t(lang, "gameacc.community.perAcc")}`}</dd></div>
   </dl>
   </div>
   <div aria-hidden className="relative hidden h-40 w-48 lg:block">
     <div className="fx-lift absolute right-2 top-0 grid size-24 place-items-center rounded-3xl bg-gradient-to-br from-[#00B4D8] to-[#0077B6] text-white shadow-[var(--elevation-card-hover)] ring-1 ring-white/30"><Warehouse size={46} /></div>
     <div className="absolute bottom-4 left-0 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 shadow-[var(--elevation-card)]" style={{ animation: "hero-fade .6s .2s ease both" }}><p className="text-[11px] font-bold text-[var(--muted)]">{t(lang, "gameacc.community.stockLeft")}</p><p className="text-base font-black tabular-nums text-[var(--primary)]">{loading ? "…" : tf(lang, "gameacc.community.accsN", { n: stockOnPage })}</p></div>
   </div>
   </div>
 </header>
 {/* Tìm kiếm kiểu store: ô nhập giống hệt store (không còn nút Tìm riêng —
    gõ là lọc trực tiếp sau 300ms), hàng dưới: số kết quả + select sắp xếp. */}
 <section aria-label={t(lang, "store.searchFilterLabel")} className="mt-7 flex flex-col gap-3">
   <form onSubmit={(e)=>e.preventDefault()} role="search" className="relative block min-w-0 flex-1">
     <label htmlFor="community-search" className="sr-only">{t(lang, "gameacc.community.searchSr")}</label>
     <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
     <input id="community-search" name="q" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder={t(lang, "gameacc.community.searchPh")} className="h-11 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-3 text-base text-foreground outline-none transition-shadow placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm" />
   </form>
   <div className="flex flex-wrap items-center gap-2">
     <p className="min-w-0 flex-1 text-sm tabular-nums text-[var(--muted)]" aria-live="polite">{loading?t(lang, "gameacc.community.loading"):total===0?t(lang, "gameacc.community.none"):tf(lang, "gameacc.community.showing", { a: start, b: end, n: total })}</p>
     {filtersActive&&<button type="button" onClick={clearFilters} className="neo-button-secondary hub-btn-sm">{t(lang, "gameacc.community.clearFilters")}</button>}
     <div className="w-36 sm:w-44">
       <select aria-label={t(lang, "store.sortLabel")} value={sort} onChange={e=>{setSort(e.target.value as SortId);setPage(1)}} className={selectClass}>
         {sortOptions.map(item=><option key={item.id} value={item.id} className="bg-popover text-foreground">{sortLabel(lang,item.id)}</option>)}
       </select>
     </div>
   </div>
 </section>
 {loading?<div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" role="status" aria-label={t(lang, "gameacc.community.loading")}>{Array.from({length:8},(_,i)=><div key={i} className={`${cardClass} overflow-hidden`}><div className="aspect-[16/10] animate-pulse bg-skeleton" /><div className="p-4"><div className="h-5 w-24 animate-pulse rounded-lg bg-skeleton" /><div className="mt-2 h-4 w-full animate-pulse rounded-lg bg-skeleton" /><div className="mt-2 h-4 w-2/3 animate-pulse rounded-lg bg-skeleton" /><div className="mt-4 h-3 w-2/3 animate-pulse rounded-lg bg-skeleton" /></div></div>)}</div>
 :items.length?<div className="stagger mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{items.map((item,index)=><article key={item.id} className={`${cardClass} group relative flex min-w-0 flex-col overflow-hidden transition-shadow duration-300 hover:shadow-[var(--elevation-card-hover)]`}>
   <div className="relative aspect-[16/10] overflow-hidden bg-[var(--secondary)]">{item.banner_image_url?<img src={item.banner_image_url} alt="" loading={page===1&&index<4?"eager":"lazy"} className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none"/>:<span className="absolute inset-0 grid place-items-center text-[var(--muted)]"><Gamepad2 size={24} aria-hidden="true"/></span>}<span className="absolute left-2 top-2 inline-flex h-6 max-w-[calc(100%-1rem)] items-center truncate rounded-lg bg-[var(--surface)] px-2 text-xs font-medium text-[var(--foreground)] shadow-[var(--elevation-card)]">{tf(lang, "gameacc.community.badge", { n: item.stock_count })}</span></div>
   <div className="flex flex-1 flex-col p-4">
     <div className="flex items-baseline justify-between gap-2"><b className="text-lg font-black tabular-nums text-[var(--primary)]">{money(item.price_vnd, lang)}</b><span className="shrink-0 text-xs font-medium text-[var(--muted)]">{t(lang, "gameacc.community.perAcc")}</span></div>
     <h3 className="mt-1 line-clamp-2 min-h-10 text-base font-black text-[var(--foreground)]"><Link href={`/store/cong-dong/${item.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:underline focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus">{item.title}</Link></h3>
     <p className="mt-2 line-clamp-2 text-sm leading-6 text-[var(--muted)]">{item.description}</p>
     <p className="mt-2 text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.community.stockPre")} <b className="text-[var(--primary)]">{tf(lang, "gameacc.community.accsN", { n: item.stock_count })}</b> {t(lang, "gameacc.community.stockSuf")}</p>
     <div className="relative z-10 mt-3"><Link className="hub-btn-secondary fx-press flex w-full items-center justify-center gap-1.5" href={`/store/cong-dong/${item.slug}`}>{t(lang, "gameacc.community.detail")} <ArrowRight size={15}/></Link></div>
   </div></article>)}</div>
 :<div className="hub-card mt-6 flex flex-col items-center justify-center px-6 py-10 text-center"><div className="mb-4 grid size-12 place-items-center rounded-xl bg-[var(--background)] text-[var(--muted)]"><Gamepad2 className="size-6" aria-hidden="true"/></div><h2 className="mb-1 text-base font-semibold text-[var(--foreground)]">{t(lang, "gameacc.community.emptyTitle")}</h2><p className="mb-4 max-w-[45ch] text-sm text-[var(--muted)]">{t(lang, "gameacc.community.emptyHint")}</p>{query&&<button type="button" onClick={clearFilters} className="hub-btn-secondary fx-press">{t(lang, "gameacc.community.clearFilters")}</button>}</div>}
 {pages>1&&<nav aria-label={t(lang, "gameacc.community.pagination")} className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row"><p className="text-sm tabular-nums text-[var(--muted)]">{tf(lang, "gameacc.community.showing", { a: start, b: end, n: total })}</p><div className="flex max-w-full flex-wrap items-center justify-center gap-1.5"><button disabled={page<=1} onClick={()=>setPage(n=>Math.max(1,n-1))} className="hub-btn-secondary fx-press"><ChevronLeft size={14} aria-hidden="true"/><span>{t(lang, "gameacc.community.prevPage")}</span></button>{pageNumbers(page,pages).map((n,i)=>typeof n==="number"?<button key={n} type="button" onClick={()=>setPage(n)} aria-current={page===n?"page":undefined} className={`grid size-8 cursor-pointer place-items-center rounded-lg text-xs font-medium tabular-nums outline-none transition-colors ${page===n?"bg-[var(--secondary)] text-[var(--foreground)]":"text-[var(--muted)] hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]"}`}>{n}</button>:<span key={`gap-${i}`} className="grid size-8 place-items-center text-xs text-[var(--muted)]" aria-hidden="true">{n}</span>)}<button disabled={page>=pages} onClick={()=>setPage(n=>Math.min(pages,n+1))} className="hub-btn-secondary fx-press"><span>{t(lang, "gameacc.community.nextPage")}</span><ChevronRight size={14} aria-hidden="true"/></button></div></nav>}</div></main>
}
/* useSearchParams cần Suspense boundary (mẫu của app/store/page.tsx). */
export default function CommunityAccountsPage(){
  return <Suspense fallback={<div className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 md:px-10"><div className="mx-auto max-w-7xl"><div className="mt-5 h-64 animate-pulse rounded-3xl bg-skeleton" /><div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">{[0,1,2,3,4,5,6,7].map(i=><div key={i} className="overflow-hidden rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]"><div className="aspect-[16/10] animate-pulse bg-skeleton" /><div className="p-4"><div className="h-5 w-24 animate-pulse rounded-lg bg-skeleton" /><div className="mt-2 h-4 w-full animate-pulse rounded-lg bg-skeleton" /><div className="mt-4 h-3 w-2/3 animate-pulse rounded-lg bg-skeleton" /></div></div>)}</div></div></div>}><CommunityAccounts /></Suspense>;
}
