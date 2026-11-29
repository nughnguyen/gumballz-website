"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Check, Eye, ExternalLink, LoaderCircle, ShoppingBag, X, ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";

type Product = { id:string; title:string; slug:string; category:"tool"|"key"|"coiz"|"game_account"; account_sale_mode?:"single"|"mystery"; account_screenshots?:string[]; gallery_urls?:string[]; description:string; cover_image_url:string|null; demo_url:string|null; price_vnd:number; discount_percent:number; key_duration_days:number|null; stock_count:number|null; tags:string[]; highlights:string[]; is_featured:boolean; view_count:number; download_count:number; sales_count:number };
const money=(n:number)=>n===0?"Miễn phí":`${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
const currency=(n:number)=>`${new Intl.NumberFormat("vi-VN").format(n)} ₫`;

export default function ProductDetailPage({ params }: { params: Promise<{ slug:string }> }) {
  const router=useRouter();const searchParams=useSearchParams();
  const [product,setProduct]=useState<Product|null>(null);const [loading,setLoading]=useState(true);
  const [activeImageIndex,setActiveImageIndex]=useState(0);
  const [showPaymentOptions,setShowPaymentOptions]=useState(false);const [walletBalance,setWalletBalance]=useState(0);const [busy,setBusy]=useState(false);const [notice,setNotice]=useState("");const [voucherCode,setVoucherCode]=useState("");
  const checkoutHandled=useRef(false);

  useEffect(()=>{let active=true;void params.then(({slug})=>fetch(`/api/products/${encodeURIComponent(slug)}`,{cache:"no-store"}).then(r=>r.json()).then(result=>{if(active&&result.success)setProduct(result.data)}).catch(()=>{}).finally(()=>{if(active)setLoading(false)}));return()=>{active=false}},[params]);
  useEffect(()=>{setActiveImageIndex(0)},[product?.id]);

  const checkout=useCallback(async(p:Product,paymentMethod:"wallet"|"banking")=>{
    setNotice("");setBusy(true);
    try{
      const {data:sessionData}=await supabase.auth.getSession();
      if(!sessionData.session){router.push(`/login?next=${encodeURIComponent(`/store/${p.slug}?checkout=1`)}`);return}
      const accessToken=sessionData.session.access_token;
      const response=await fetch("/api/products/checkout",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${accessToken}`},body:JSON.stringify({productId:p.id,paymentMethod,voucherCode})});
      const order=await response.json();
      if(!response.ok||!order.success){setNotice(order.error||"Không thể tạo đơn hàng.");return}
      setShowPaymentOptions(false);
      if(order.paidWithWallet||order.free){
        if(order.category==="key"){
          const check=await fetch(`/api/check-transaction?id=${encodeURIComponent(order.id)}`,{headers:{Authorization:`Bearer ${accessToken}`},cache:"no-store"});
          const issued=await check.json();
          if(issued.success&&issued.key){router.push(`/keys/claim?key=${encodeURIComponent(issued.key)}`);return}
        }
        router.push("/account");return;
      }
      const expiry=Math.floor(Date.now()/1000)+600;
      router.push(`/payment?amount=${order.amount}&content=${encodeURIComponent(order.content)}&method=Banking&expiry=${expiry}&txId=${order.id}`);
    }catch{setNotice("Máy chủ chưa phản hồi. Vui lòng thử lại.")}finally{setBusy(false)}
  },[router,voucherCode]);

  const openPaymentOptions=useCallback(async(p:Product)=>{
    setNotice("");
    if(p.category==="coiz"){router.push("/store/coiz");return}
    if(p.price_vnd===0){await checkout(p,"banking");return}
    setBusy(true);
    try{
      const {data:sessionData}=await supabase.auth.getSession();
      if(!sessionData.session){router.push(`/login?next=${encodeURIComponent(`/store/${p.slug}?checkout=1`)}`);return}
      setShowPaymentOptions(true);
      const response=await fetch("/api/wallet",{headers:{Authorization:`Bearer ${sessionData.session.access_token}`},cache:"no-store"});
      const wallet=await response.json();
      if(!response.ok||!wallet.success){setNotice(wallet.error||"Không tải được số dư ví.");return}
      setWalletBalance(Number(wallet.balance)||0);
    }catch{setNotice("Không tải được số dư ví.")}finally{setBusy(false)}
  },[checkout,router]);

  useEffect(()=>{
    if(!loading&&product&&searchParams.get("checkout")==="1"&&!checkoutHandled.current){checkoutHandled.current=true;void openPaymentOptions(product)}
  },[loading,openPaymentOptions,product,searchParams]);

  if(loading)return <main className="min-h-screen bg-[var(--background)] px-5 pt-6"><div className="mx-auto max-w-5xl animate-pulse rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)] p-8"><div className="h-72 rounded-xl bg-[var(--background)]"/><div className="mt-6 h-8 w-2/3 rounded bg-[var(--background)]"/></div></main>;
  if(!product)return <main className="min-h-screen bg-[var(--background)] px-5 pt-6"><div className="mx-auto max-w-5xl rounded-2xl bg-[var(--surface)] p-8 text-center"><h1 className="text-3xl font-black text-[var(--primary)]">Không tìm thấy sản phẩm</h1><Link href="/store" className="mt-5 inline-flex items-center gap-2 font-bold text-[var(--primary)] underline"><ArrowLeft size={17}/> Về cửa hàng</Link></div></main>;
  const inStock=product.stock_count===null||product.stock_count>0;
  const productImages=[product.cover_image_url,...(product.gallery_urls||[])].filter((url):url is string=>Boolean(url));
  const activeImage=productImages[activeImageIndex];

  return <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 text-[var(--foreground)] md:px-10"><div className="mx-auto max-w-6xl">
    <Link href="/store" className="inline-flex items-center gap-2 text-sm font-extrabold text-[var(--primary)] hover:underline"><ArrowLeft size={16}/> Cửa hàng</Link>
    <div className="mt-6 grid grid-cols-1 overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[var(--elevation-card-hover)]">
      <div className="bg-gradient-to-br from-[var(--secondary)] to-[var(--primary-light)] p-4 sm:p-6">
        <div className="group relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-inner">
          {activeImage?<img key={activeImage} src={activeImage} alt={`${product.title} — ảnh ${activeImageIndex+1}`} className="size-full object-contain transition-opacity duration-300"/>:<div className="grid size-full place-items-center text-7xl font-black text-[var(--primary)]">GZ</div>}
          {productImages.length>1&&<><button type="button" onClick={()=>setActiveImageIndex(index=>(index-1+productImages.length)%productImages.length)} aria-label="Xem ảnh trước" className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-[var(--border-strong)] bg-white/90 text-[var(--primary)] shadow-lg transition hover:scale-105"><ChevronLeft size={22}/></button><button type="button" onClick={()=>setActiveImageIndex(index=>(index+1)%productImages.length)} aria-label="Xem ảnh tiếp theo" className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-[var(--border-strong)] bg-white/90 text-[var(--primary)] shadow-lg transition hover:scale-105"><ChevronRight size={22}/></button><span className="absolute bottom-3 right-3 rounded-full bg-black/85 px-3 py-1 text-xs font-bold text-white">{activeImageIndex+1} / {productImages.length}</span></>}
        </div>
        {productImages.length>1&&<div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Ảnh sản phẩm">{productImages.map((url,index)=><button key={`${url}-${index}`} type="button" role="tab" aria-selected={activeImageIndex===index} aria-label={`Xem ảnh ${index+1}`} onClick={()=>setActiveImageIndex(index)} className={`size-[4.5rem] shrink-0 overflow-hidden rounded-xl border-2 bg-[var(--surface)] transition sm:size-20 ${activeImageIndex===index?"border-[var(--border-strong)] ring-2 ring-[#3BA7F2]/30":"border-white opacity-70 hover:opacity-100"}`}><img src={url} alt="" loading="lazy" className="size-full object-cover"/></button>)}</div>}
        <p className="mt-2 text-center text-xs font-semibold text-[var(--primary)]/65">{productImages.length>1?"Chọn ảnh thu nhỏ hoặc dùng nút mũi tên để xem thêm":"Ảnh sản phẩm"}</p>
      </div>
      <section className="flex flex-col p-6 sm:p-9">
        <div className="flex flex-wrap gap-2"><span className="rounded-full bg-[var(--background)] px-3 py-1 text-xs font-black uppercase text-[var(--primary)]">{product.category}</span>{product.is_featured&&<span className="rounded-full bg-[var(--primary-light)]/40 px-3 py-1 text-xs font-black text-[var(--primary)]">Nổi bật</span>}</div>
        <h1 className="mt-4 text-3xl font-black leading-tight text-[var(--primary)] sm:text-4xl">{product.title}</h1>
        <p className="mt-4 whitespace-pre-line text-sm leading-7 text-[var(--muted)]">{product.description}</p>
        <div className="mt-5 flex flex-wrap gap-2">{(product.tags||[]).map(tag=><span key={tag} className="rounded-full border border-[#3BA7F2]/25 bg-[var(--background)] px-3 py-1 text-xs font-semibold">{tag}</span>)}</div>
        {product.category==="game_account"&&<p className="mt-3 rounded-lg bg-[var(--background)] p-3 text-sm font-bold">{product.account_sale_mode==="mystery"?"Túi mù: hệ thống giao ngẫu nhiên một tài khoản sau khi xác nhận thanh toán.":"Acc lẻ: thông tin đăng nhập sẽ hiện trong tài khoản sau thanh toán."}</p>}<div className="mt-6 grid grid-cols-2 gap-3"><div className="flex items-center gap-2 rounded-xl bg-[var(--background)] p-3 text-sm font-bold text-[var(--primary)]"><Eye size={17} className="text-[var(--primary)]"/>{(product.view_count||0).toLocaleString("vi-VN")} lượt xem</div><div className="flex items-center gap-2 rounded-xl bg-[var(--background)] p-3 text-sm font-bold text-[var(--primary)]"><ShoppingBag size={17} className="text-[var(--primary)]"/>{(product.sales_count||0).toLocaleString("vi-VN")} {"\u0111\u00e3 b\u00e1n"}</div></div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-strong)] pt-6"><div><div className="flex flex-wrap items-center gap-2">{product.discount_percent>0&&<del className="text-sm font-bold text-red-600">{money(product.price_vnd)}</del>}<strong className="inline-block rounded-xl bg-[var(--primary-light)] px-4 py-2 text-2xl font-black text-[var(--primary)]">{money(Math.round(product.price_vnd*(100-(product.discount_percent||0))/100))}</strong>{product.discount_percent>0&&<span className="rounded bg-red-100 px-2 py-1 text-xs font-black text-red-700">-{product.discount_percent}%</span>}</div>{product.category==="key"&&product.key_duration_days&&<p className="mt-1 text-xs text-[var(--muted)]">Thời hạn {product.key_duration_days} ngày</p>}</div><span className={`rounded-full px-3 py-1 text-xs font-black ${inStock?"bg-[var(--primary-light)]/50 text-[var(--primary)]":"bg-rose-100 text-rose-800"}`}>{inStock?"Còn hàng":"Hết hàng"}</span></div>
        {notice&&<p role="status" className="mt-4 rounded-xl bg-[var(--background)] p-3 text-sm font-semibold text-[var(--primary)]">{notice}</p>}
        <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={()=>void openPaymentOptions(product)} disabled={!inStock||busy} className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-3 font-black text-white shadow-lg hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-50`}>{busy?<><LoaderCircle className="animate-spin" size={17}/> Đang chuẩn bị…</>:product.price_vnd===0?"Nhận sản phẩm":"Mua ngay"}<ArrowUpRight size={17}/></button>{product.demo_url&&<a href={product.demo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] px-4 py-3 text-sm font-bold text-[var(--primary)]"><ExternalLink size={16}/> Xem demo</a>}</div>
      </section>
    </div>
    {product.highlights?.length>0&&<section className="mt-5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6"><h2 className="text-lg font-black text-[var(--primary)]">Điểm nổi bật</h2><ul className="mt-4 grid gap-3 sm:grid-cols-2">{product.highlights.map((item,index)=><li key={index} className="flex gap-2 text-sm"><Check size={17} className="shrink-0 text-[var(--primary)]"/>{item}</li>)}</ul></section>}
  </div>
  {showPaymentOptions&&<div className="fixed inset-0 z-[100] grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-labelledby="product-payment-title"><section className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[var(--elevation-popover)]"><div className="flex items-start justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-widest text-[var(--primary)]">Thanh toán</p><h2 id="product-payment-title" className="mt-1 text-2xl font-black text-[var(--primary)]">Chọn cách thanh toán</h2></div><button type="button" onClick={()=>setShowPaymentOptions(false)} aria-label="Đóng" className="rounded-lg p-2 text-[var(--muted)] hover:bg-[var(--background)]"><X size={19}/></button></div><p className="mt-4 font-bold">{product.title} · {money(Math.round(product.price_vnd*(100-(product.discount_percent||0))/100))}</p><label className="mt-3 block text-sm font-bold">Voucher code<input value={voucherCode} onChange={e=>setVoucherCode(e.target.value.toUpperCase())} maxLength={32} className="neo-field mt-1 w-full" placeholder="Enter a code"/></label><p className="mt-3 rounded-xl bg-[var(--background)] p-3 text-sm font-bold text-[var(--primary)]">Số dư ví hiện tại: {currency(walletBalance)}</p>{walletBalance<Math.round(product.price_vnd*(100-(product.discount_percent||0))/100)&&<p className="mt-2 text-sm font-semibold text-rose-700">Ví còn thiếu {money(Math.round(product.price_vnd*(100-(product.discount_percent||0))/100)-walletBalance)}.</p>}{notice&&<p role="status" className="mt-3 rounded-xl bg-[var(--background)] p-3 text-sm font-semibold text-[var(--primary)]">{notice}</p>}<button type="button" onClick={()=>void checkout(product,"wallet")} disabled={busy} className="neo-button mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50">{busy?<><LoaderCircle size={17} className="animate-spin"/> Đang xử lý…</>:"Thanh toán bằng ví"}</button><button type="button" onClick={()=>void checkout(product,"banking")} disabled={busy} className="neo-button-secondary mt-3 w-full">Chuyển khoản ngân hàng</button><button type="button" onClick={()=>setShowPaymentOptions(false)} disabled={busy} className="mt-4 w-full text-sm font-bold text-[var(--muted)] underline">Để sau</button></section></div>}
  </main>;
}

