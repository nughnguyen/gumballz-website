"use client";
import Link from "next/link";
import CategoryNotice from "@/app/store/game-accounts/CategoryNotice";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, ChevronLeft, ChevronRight, CreditCard, Gamepad2, Gift, Search, Shuffle, Sparkles } from "lucide-react";
import { t, tf, useLang, type Lang } from "@/app/components/language";
type Offer={id:string;slug:string;offer_type:"mystery"|"individual";title:string;description:string;details:string;banner_image_url:string|null;gallery_urls:string[];price_vnd:number;stock_count:number};
type Pack={id:string;code:string};
type SortId="newest"|"price_asc"|"price_desc";
const money=(n:number, lang: Lang)=>n===0?t(lang, "gameacc.free"):`${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
/* Thẻ lưới + ô select — y hệt StoreCatalog / trang acc cộng đồng. */
const cardClass="rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]";
const selectClass="h-11 w-full cursor-pointer rounded-xl border border-border-strong bg-surface px-3.5 text-base text-foreground outline-none transition-shadow placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm";
const searchInputClass="h-11 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-3 text-base text-foreground outline-none transition-shadow placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm";
/* Điểm nhấn túi mù: xanh dương → tím (khác acc-game xanh dương và
   acc cộng đồng ngọc lục). Dùng cho hero + banner dự phòng + chip mã. */
const mysteryGradient="bg-gradient-to-br from-[#1D4ED8] via-[#6D28D9] to-[#9333EA]";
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
function MysteryShopContent(){
 const lang = useLang();
 const router=useRouter();
 const params=useSearchParams();
 const offerSlug=params.get("offer")||"";
 const initialQ=params.get("q")||"";
 const initialSort=(params.get("sort")==="price_asc"||params.get("sort")==="price_desc"?params.get("sort"):"newest") as SortId;
 const [offers,setOffers]=useState<Offer[]>([]),[offer,setOffer]=useState<Offer|null>(null),[packs,setPacks]=useState<Pack[]>([]),[q,setQ]=useState(initialQ),[debounced,setDebounced]=useState(initialQ),[sort,setSort]=useState<SortId>(initialSort),[page,setPage]=useState(Number(params.get("page"))||1),[total,setTotal]=useState(0),[loading,setLoading]=useState(true),[packsLoading,setPacksLoading]=useState(false),[notice,setNotice]=useState("");
 const prevSlug=useRef<string|undefined>(undefined);
 /* Đổi chế độ (chọn loại ↔ xem mã): từ khóa tìm kiếm của chế độ cũ không
    mang sang chế độ mới — lần đầu mount thì giữ ?q= trên URL. */
 useEffect(()=>{if(prevSlug.current!==undefined&&prevSlug.current!==offerSlug){setQ("");setDebounced("");setPage(1)}prevSlug.current=offerSlug},[offerSlug]);
 /* Tìm kiếm trực tiếp kiểu store: gõ xong chờ 300ms mới gọi API (trước đây
    gọi lại mỗi lần gõ phím), về trang 1 mỗi khi từ khóa đổi. */
 useEffect(()=>{const timer=window.setTimeout(()=>{setDebounced(q);setPage(1)},300);return()=>window.clearTimeout(timer)},[q]);
 /* Đồng bộ ?offer= & ?q= & ?sort= lên URL như store (router.replace, không cuộn). */
 useEffect(()=>{
   const next=new URLSearchParams();
   if(offerSlug)next.set("offer",offerSlug);
   if(debounced.trim())next.set("q",debounced.trim());
   if(sort!=="newest")next.set("sort",sort);
   const nextStr=next.toString();
   if(nextStr!==params.toString())router.replace(`/store/tui-mu${nextStr?`?${nextStr}`:""}`,{scroll:false});
 },[debounced,sort,offerSlug,params,router]);
 useEffect(()=>{
   /* Đang xem mã của 1 loại túi thì KHÔNG tải lại danh sách loại túi khi
      gõ tìm mã — trước đây từ khóa mã lọc luôn danh sách loại, làm mất loại
      đang chọn và xóa sạch lưới mã (offers rỗng → offer null → packs []). */
   if(offerSlug&&offers.length>0)return;
   let active=true;setLoading(true);
   const qs=new URLSearchParams({type:"mystery",page:"1"});
   if(debounced.trim())qs.set("q",debounced.trim());
   if(sort!=="newest")qs.set("sort",sort);
   fetch(`/api/game-accounts/offers?${qs}`,{cache:"no-store"}).then(r=>r.json()).then(d=>{if(active&&d.success)setOffers(d.data||[]);else if(active)setNotice(d.error||t(lang, "gameacc.mystery.loadOffersFail"))}).finally(()=>{if(active)setLoading(false)});return()=>{active=false};
 },[lang,debounced,sort,offerSlug,offers.length]);
 useEffect(()=>{
   const selected=offers.find(x=>x.slug===offerSlug);
   if(!offerSlug||!offers.length){setOffer(null);setPacks([]);setTotal(0);return}
   if(!selected){setOffer(null);setPacks([]);setTotal(0);return}
   let active=true;setPacksLoading(true);setOffer(selected);
   const qs=new URLSearchParams({offerId:selected.id,page:String(page)});
   if(debounced.trim())qs.set("q",debounced.trim());
   fetch(`/api/game-accounts/packs?${qs}`,{cache:"no-store"}).then(r=>r.json()).then(d=>{if(!active)return;if(d.success){setOffer({...selected,...d.offer});setPacks(d.packs||[]);setTotal(d.total||0)}else{setPacks([]);setTotal(0);setNotice(d.error||t(lang, "gameacc.mystery.loadCodesFail"))}}).finally(()=>{if(active)setPacksLoading(false)});return()=>{active=false};
 },[lang,offers,offerSlug,page,debounced]);
 function clearFilters(){setQ("");setDebounced("");setSort("newest");setPage(1)}
 const filtersActive=q.trim()!==""||sort!=="newest";
 const totalPages=Math.max(1,Math.ceil(total/30));
 const start=total===0?0:(page-1)*30+1;
 const end=Math.min(total,page*30);
 const minPrice = useMemo(() => offers.length ? Math.min(...offers.map((o) => o.price_vnd)) : null, [offers]);
 const totalCodes = useMemo(() => offers.reduce((s, o) => s + (o.stock_count || 0), 0), [offers]);
 return <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 text-[var(--foreground)] md:px-10"><CategoryNotice type="mystery"/><div className="mx-auto max-w-7xl">
 {/* Hero túi mù làm lại: gradient xanh dương → tím trôi, sao lấp lánh +
    sao băng trắng, 3 bước mở túi dạng chip kính, giá từ + tổng mã còn. */}
 <header className={`relative mt-5 overflow-hidden rounded-3xl ${mysteryGradient} p-6 text-white shadow-[var(--elevation-card-hover)] sm:p-9`}>
   <span aria-hidden className="meteor meteor-light" style={{ right: "26%", animationDelay: "1s" }} />
   <span aria-hidden className="meteor meteor-light" style={{ right: "58%", animationDelay: "3s" }} />
   <span aria-hidden className="fx-star" style={{ top: "14%", right: "8%", fontSize: 13, animationDelay: ".3s" }} />
   <span aria-hidden className="fx-star" style={{ top: "70%", right: "30%", fontSize: 9, animationDelay: "1.2s" }} />
   <div aria-hidden className="absolute -left-20 -top-24 size-72 rounded-full bg-white/10 blur-3xl" />
   <div className="relative flex gap-8">
   <div className="min-w-0 flex-1">
   <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-black uppercase tracking-wide"><Sparkles size={14}/> Game account shop</p>
   <h1 className="mt-4 text-4xl font-black tracking-tight sm:text-5xl">{t(lang, "gameacc.mystery.title")}</h1>
   <p className="mt-2 max-w-2xl text-sm leading-6 text-white/85">{t(lang, "gameacc.mystery.sub")}</p>
   <ol className="stagger mt-6 grid gap-3 sm:grid-cols-3">
     {[{icon:Gift,labelKey:"gameacc.mystery.step1"},{icon:CreditCard,labelKey:"gameacc.mystery.step2"},{icon:Shuffle,labelKey:"gameacc.mystery.step3"}].map((s)=>(
       <li key={s.labelKey} className="fx-lift flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 transition-colors hover:bg-white/15"><s.icon size={18} className="shrink-0"/><span className="text-sm font-bold">{t(lang, s.labelKey)}</span></li>
     ))}
   </ol>
   {minPrice !== null && <><dl className="mt-6 flex flex-wrap gap-2.5">
     <div className="rounded-2xl bg-white/10 px-4 py-2.5 ring-1 ring-white/20 backdrop-blur"><dt className="text-[11px] font-bold uppercase tracking-wide text-white/70">{t(lang, "gameacc.mystery.fromPriceA")}</dt><dd className="mt-0.5 text-lg font-black tabular-nums text-white">{money(minPrice, lang)} <span className="text-xs font-bold text-white/75">{tf(lang, "gameacc.mystery.fromPriceB", { n: offers.length })}</span></dd></div>
   </dl><p className="mt-3 text-sm font-bold text-white/85">{tf(lang, "gameacc.mystery.badgeLeft", { n: totalCodes })}</p></>}
   </div>
   <div aria-hidden className="relative hidden w-52 shrink-0 lg:block">
     <div className="fx-lift absolute right-2 top-1 grid size-32 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/30 backdrop-blur"><Gift size={56} /></div>
     <span className="absolute bottom-3 left-1 grid size-12 place-items-center rounded-2xl bg-white/15 text-lg font-black text-white ring-1 ring-white/25 backdrop-blur" style={{ animation: "hero-fade .6s .2s ease both" }}>?</span>
     <span className="absolute bottom-12 right-24 grid size-10 place-items-center rounded-2xl bg-white/10 text-base font-black text-white ring-1 ring-white/25 backdrop-blur" style={{ animation: "hero-fade .6s .35s ease both" }}>?</span>
     <span className="fx-star" style={{ top: "6%", left: "10%", fontSize: 12, animationDelay: ".7s" }} />
   </div>
   </div>
 </header>
 {/* Thông báo lỗi: thẻ cảnh báo đúng style site, giữ role="status" và nội dung lỗi thật. */}
 {notice&&<div role="status" className="mt-5 flex gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4"><AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-500"/><div><p className="text-sm font-black text-rose-600 dark:text-rose-400">{t(lang, "gameacc.mystery.loadFail")}</p><p className="mt-0.5 text-sm font-medium text-[var(--foreground)]/80">{notice}</p></div></div>}
 {!offerSlug?<>
 {/* Chế độ chọn loại túi: tiêu đề + tìm kiếm kiểu store (gõ là lọc, có sắp
    xếp giá) + lưới thẻ loại túi. */}
 <section className="mt-8">
   <div className="flex flex-wrap items-end justify-between gap-2">
     <div><h2 className="text-2xl font-black text-[var(--foreground)]">{t(lang, "gameacc.mystery.pickType")}</h2><p className="mt-1 text-sm text-[var(--muted)]">{t(lang, "gameacc.mystery.pickHint")}</p></div>
   </div>
   <div aria-label={t(lang, "store.searchFilterLabel")} className="mt-4 flex flex-col gap-3">
     <div className="flex flex-col gap-2 md:flex-row">
       <form onSubmit={(e)=>e.preventDefault()} role="search" className="relative block min-w-0 flex-1">
         <label htmlFor="mystery-search" className="sr-only">{t(lang, "gameacc.mystery.searchSr")}</label>
         <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
         <input id="mystery-search" name="q" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={t(lang, "gameacc.mystery.searchPh")} className={searchInputClass} />
       </form>
       <div className="md:w-56">
         <select aria-label={t(lang, "store.sortLabel")} value={sort} onChange={e=>{setSort(e.target.value as SortId);setPage(1)}} className={selectClass}>
           {sortOptions.map(item=><option key={item.id} value={item.id} className="bg-popover text-foreground">{sortLabel(lang,item.id)}</option>)}
         </select>
       </div>
     </div>
     <div className="flex flex-wrap items-center gap-2">
       <p className="min-w-0 flex-1 text-sm tabular-nums text-[var(--muted)]" aria-live="polite">{loading?t(lang, "gameacc.mystery.loadingItems"):tf(lang, "store.productsCount", { n: offers.length })}</p>
       {filtersActive&&<button type="button" onClick={clearFilters} className="neo-button-secondary hub-btn-sm">{t(lang, "gameacc.community.clearFilters")}</button>}
     </div>
   </div>
   {loading?<div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-label={t(lang, "gameacc.mystery.loadingItems")}>{Array.from({length:3},(_,i)=><div key={i} className={`${cardClass} overflow-hidden`}><div className="aspect-[16/9] animate-pulse bg-skeleton" /><div className="p-5"><div className="h-5 w-40 animate-pulse rounded-lg bg-skeleton" /><div className="mt-2 h-4 w-full animate-pulse rounded-lg bg-skeleton" /><div className="mt-4 h-6 w-32 animate-pulse rounded-lg bg-skeleton" /></div></div>)}</div>
   :offers.length?<div className="stagger mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{offers.map((item,index)=><article key={item.id} className={`${cardClass} group relative flex min-w-0 flex-col overflow-hidden transition-shadow duration-300 hover:shadow-[var(--elevation-card-hover)]`}>
     <div className={`relative aspect-[16/9] overflow-hidden ${mysteryGradient}`}>{item.banner_image_url?<img src={item.banner_image_url} alt="" loading={index<3?"eager":"lazy"} className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none"/>:<span aria-hidden className="absolute inset-0 grid place-items-center text-7xl font-black text-white/25">?</span>}<span className="absolute left-3 top-3 rounded-full bg-black/45 px-3 py-1 text-xs font-black text-white backdrop-blur">{tf(lang, "gameacc.mystery.badge", { n: item.stock_count })}</span></div>
     <div className="flex flex-1 flex-col p-5">
       <h3 className="text-xl font-black text-[var(--foreground)]"><Link href={`/store/tui-mu?offer=${encodeURIComponent(item.slug)}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:underline focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus">{item.title}</Link></h3>
       <p className="mt-2 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-[var(--muted)]">{item.description}</p>
       <div className="relative z-10 mt-4 flex items-center justify-between gap-3"><b className="text-xl font-black tabular-nums text-[var(--primary)]">{money(item.price_vnd, lang)} <span className="text-xs font-bold text-[var(--muted)]">{t(lang, "gameacc.mystery.perDraw")}</span></b><Link href={`/store/tui-mu?offer=${encodeURIComponent(item.slug)}`} className="hub-btn-secondary fx-press">{t(lang, "gameacc.mystery.viewCodes")} <ArrowRight size={15}/></Link></div>
     </div>
   </article>)}</div>
   :<div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-10 text-center shadow-[var(--elevation-card)]"><div className="mb-4 grid size-12 place-items-center rounded-xl bg-[var(--background)] text-[var(--muted)]"><Gamepad2 className="size-6" aria-hidden="true"/></div><h2 className="mb-1 text-base font-semibold text-[var(--foreground)]">{t(lang, "gameacc.mystery.noPacks")}</h2>{q&&<button type="button" onClick={clearFilters} className="hub-btn-secondary fx-press mt-4">{t(lang, "gameacc.community.clearFilters")}</button>}</div>}
 </section></>:<>
 {/* Chế độ xem mã của 1 loại túi: quay lại danh sách + thẻ giới thiệu loại
    túi + tìm mã kiểu store + lưới vé mã túi + phân trang số. */}
 <Link href="/store/tui-mu" className="mt-7 inline-flex items-center gap-1.5 text-sm font-black text-[var(--primary)] hover:underline"><ChevronLeft size={16} aria-hidden="true"/>{t(lang, "gameacc.mystery.pickType")}</Link>
 {!loading&&offerSlug&&!offer?<div className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-6 py-10 text-center shadow-[var(--elevation-card)]"><div className="mb-4 grid size-12 place-items-center rounded-xl bg-[var(--background)] text-[var(--muted)]"><Gamepad2 className="size-6" aria-hidden="true"/></div><h2 className="mb-1 text-base font-semibold text-[var(--foreground)]">{t(lang, "gameacc.mystery.noPacks")}</h2></div>
 :offer&&<><div className={`${cardClass} mt-4 grid overflow-hidden md:grid-cols-[.9fr_1.1fr]`}>
   <div className={`relative min-h-52 overflow-hidden ${mysteryGradient}`}>{offer.banner_image_url?<img src={offer.banner_image_url} alt="" className="absolute inset-0 size-full object-cover"/>:<span aria-hidden className="absolute inset-0 grid place-items-center text-8xl font-black text-white/25">?</span>}<span className="absolute left-3 top-3 rounded-full bg-black/45 px-3 py-1 text-xs font-black text-white backdrop-blur">{tf(lang, "gameacc.mystery.badgeLeft", { n: offer.stock_count })}</span></div>
   <div className="p-5 sm:p-7">
     <h2 className="text-2xl font-black text-[var(--foreground)]">{offer.title}</h2>
     <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[var(--muted)]">{offer.description}</p>
     <div className="mt-4 flex flex-wrap items-center gap-3"><b className="text-2xl font-black tabular-nums text-[var(--primary)]">{money(offer.price_vnd, lang)} <span className="text-sm font-bold text-[var(--muted)]">{t(lang, "gameacc.mystery.perDraw")}</span></b><span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary-light)] px-3 py-1 text-xs font-black text-[var(--primary)]"><Shuffle size={13}/> {t(lang, "gameacc.mystery.randomAcc")}</span></div>
   </div>
 </div>
 <section className="mt-8">
   <div className="flex flex-wrap items-end justify-between gap-2">
     <div><h2 className="text-2xl font-black text-[var(--foreground)]">{t(lang, "gameacc.mystery.codesTitle")}</h2><p className="mt-1 text-sm text-[var(--muted)]">{t(lang, "gameacc.mystery.codesHint")}</p></div>
   </div>
   <div aria-label={t(lang, "store.searchFilterLabel")} className="mt-4 flex flex-col gap-3">
     <form onSubmit={(e)=>e.preventDefault()} role="search" className="relative block min-w-0 flex-1">
       <label htmlFor="mystery-code-search" className="sr-only">{t(lang, "gameacc.mystery.searchCodeSr")}</label>
       <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
       <input id="mystery-code-search" name="q" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={t(lang, "gameacc.mystery.searchCodePh")} className={searchInputClass} />
     </form>
     <div className="flex flex-wrap items-center gap-2">
       <p className="min-w-0 flex-1 text-sm tabular-nums text-[var(--muted)]" aria-live="polite">{packsLoading?t(lang, "gameacc.mystery.loadingItems"):total===0?t(lang, "gameacc.mystery.noCodes"):tf(lang, "gameacc.mystery.pageOf", { page, total: totalPages })}</p>
       {q.trim()!==""&&<button type="button" onClick={clearFilters} className="neo-button-secondary hub-btn-sm">{t(lang, "gameacc.community.clearFilters")}</button>}
     </div>
   </div>
   {packsLoading?<div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" role="status" aria-label={t(lang, "gameacc.mystery.loadingItems")}>{Array.from({length:4},(_,i)=><div key={i} className={`${cardClass} overflow-hidden`}><div className="aspect-[16/10] animate-pulse bg-skeleton" /><div className="p-4"><div className="h-6 w-24 animate-pulse rounded-lg bg-skeleton" /><div className="mt-3 h-4 w-full animate-pulse rounded-lg bg-skeleton" /><div className="mt-3 h-5 w-20 animate-pulse rounded-lg bg-skeleton" /></div></div>)}</div>
   :packs.length?<div className="stagger mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{packs.map((pack,index)=><Link key={pack.id} href={`/store/tui-mu/${encodeURIComponent(pack.code)}`} className={`${cardClass} group overflow-hidden transition-shadow duration-300 hover:shadow-[var(--elevation-card-hover)]`}>
     {/* Thẻ vé túi mù: banner + mã vé + đường đứt kiểu vé, giá, CTA. */}
     <div className={`relative aspect-[16/10] overflow-hidden ${mysteryGradient}`}>{offer.banner_image_url?<img src={offer.banner_image_url} alt="" loading={index<4?"eager":"lazy"} className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none"/>:<span aria-hidden className="absolute inset-0 grid place-items-center text-6xl font-black text-white/25">?</span>}</div>
     <div className="p-4"><span className="rounded-lg bg-[#7C3AED] px-2.5 py-1 font-mono text-xs font-black text-white">{pack.code}</span><p className="mt-3 line-clamp-1 text-sm font-black text-[var(--foreground)]">{offer.title}</p><div className="my-3 border-t border-dashed border-[var(--border-strong)]"/><div className="flex items-center justify-between gap-2"><p className="text-lg font-black tabular-nums text-[var(--primary)]">{money(offer.price_vnd, lang)}</p><span className="inline-flex items-center gap-1 text-sm font-black text-[var(--primary)]">{t(lang, "gameacc.mystery.viewDetail")} <ArrowRight className="ml-1 inline" size={15}/></span></div></div></Link>)}</div>
   :<div className="mt-5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center font-bold shadow-[var(--elevation-card)]">{t(lang, "gameacc.mystery.noCodes")}</div>}
   {totalPages>1&&<nav aria-label={t(lang, "gameacc.mystery.pager")} className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row"><p className="text-sm tabular-nums text-[var(--muted)]">{tf(lang, "gameacc.mystery.pageOf", { page, total: totalPages })}</p><div className="flex max-w-full flex-wrap items-center justify-center gap-1.5"><button disabled={page<=1} onClick={()=>setPage(n=>Math.max(1,n-1))} className="hub-btn-secondary fx-press"><ChevronLeft size={14} aria-hidden="true"/><span>{t(lang, "gameacc.mystery.prevPage")}</span></button>{pageNumbers(page,totalPages).map((n,i)=>typeof n==="number"?<button key={n} type="button" onClick={()=>setPage(n)} aria-current={page===n?"page":undefined} className={`grid size-8 cursor-pointer place-items-center rounded-lg text-xs font-medium tabular-nums outline-none transition-colors ${page===n?"bg-[var(--secondary)] text-[var(--foreground)]":"text-[var(--muted)] hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]"}`}>{n}</button>:<span key={`gap-${i}`} className="grid size-8 place-items-center text-xs text-[var(--muted)]" aria-hidden="true">{n}</span>)}<button disabled={page>=totalPages} onClick={()=>setPage(n=>Math.min(totalPages,n+1))} className="hub-btn-secondary fx-press"><span>{t(lang, "gameacc.mystery.nextPage")}</span><ChevronRight size={14} aria-hidden="true"/></button></div></nav>}
 </section></>}
 </>}
 </div></main>}

/* useSearchParams cần Suspense boundary (mẫu của app/store/page.tsx). */
export default function MysteryShop(){
  return <Suspense fallback={<main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 md:px-10"><div className="mx-auto max-w-7xl"><div className="mt-5 h-72 animate-pulse rounded-3xl bg-skeleton" /><div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[0,1,2].map(i=><div key={i} className={`${cardClass} overflow-hidden`}><div className="aspect-[16/9] animate-pulse bg-skeleton" /><div className="p-5"><div className="h-5 w-40 animate-pulse rounded-lg bg-skeleton" /><div className="mt-2 h-4 w-full animate-pulse rounded-lg bg-skeleton" /><div className="mt-4 h-6 w-32 animate-pulse rounded-lg bg-skeleton" /></div></div>)}</div></div></main>}><MysteryShopContent/></Suspense>;
}
