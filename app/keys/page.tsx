"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, Clock3, Crown, Gift, KeyRound, LoaderCircle, Mail, ShieldCheck, Smartphone, Terminal } from "lucide-react";
import KeyLookup from "../components/KeyLookup";
import { supabase } from "@/app/utils/supabaseClient";

const packages=[{days:1,price:2000},{days:7,price:12000},{days:30,price:50000},{days:365,price:500000}];
const money=(n:number)=>`${new Intl.NumberFormat("vi-VN").format(n)} ₫`;

export default function KeysPage(){
  const router=useRouter();const [category,setCategory]=useState<"mod"|"roblox">("mod");const [days,setDays]=useState(30);const [busy,setBusy]=useState<"free"|"premium"|null>(null);const [shortLink,setShortLink]=useState("");const [note,setNote]=useState("");const [walletBalance,setWalletBalance]=useState(0);const [showPaymentOptions,setShowPaymentOptions]=useState(false);
  const selected=packages.find(p=>p.days===days)||packages[2];
  async function getFree(){setBusy("free");setNote("");setShortLink("");try{const response=await fetch("/api/keys/generate-free",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:category})});const result=await response.json();if(!response.ok||!result.success){setNote(result.error||"Không thể tạo key miễn phí.");return}setShortLink(result.shortLink)}catch{setNote("Máy chủ chưa phản hồi. Vui lòng thử lại.")}finally{setBusy(null)}}
  async function buyPremium(){setBusy("premium");setNote("");try{const{data:sessionData}=await supabase.auth.getSession();if(!sessionData.session){router.push(`/login?next=${encodeURIComponent("/keys")}`);return}const response=await fetch("/api/wallet",{headers:{Authorization:`Bearer ${sessionData.session.access_token}`},cache:"no-store"});const wallet=await response.json();if(!response.ok||!wallet.success){setNote(wallet.error||"Không tải được số dư ví.");return}setWalletBalance(Number(wallet.balance)||0);setShowPaymentOptions(true)}catch{setNote("Không tải được số dư ví.")}finally{setBusy(null)}}
  async function payPremium(method:"wallet"|"banking"){setBusy("premium");setNote("");try{const{data:sessionData}=await supabase.auth.getSession();if(!sessionData.session){router.push(`/login?next=${encodeURIComponent("/keys")}`);return}if(method==="wallet"){const response=await fetch("/api/keys/checkout-wallet",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${sessionData.session.access_token}`},body:JSON.stringify({category,durationDays:days})});const result=await response.json();if(!response.ok||!result.success){setNote(result.error||"Không thể thanh toán bằng ví.");return}setShowPaymentOptions(false);const check=await fetch(`/api/check-transaction?id=${encodeURIComponent(result.id)}`,{headers:{Authorization:`Bearer ${sessionData.session.access_token}`},cache:"no-store"});const issued=await check.json();if(issued.success&&issued.key){router.push(`/keys/claim?key=${encodeURIComponent(issued.key)}`);return}router.push("/account");return}const content=`KEY${crypto.randomUUID().replaceAll("-","").slice(0,12).toUpperCase()}`;const response=await fetch("/api/create-transaction",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${sessionData.session.access_token}`},body:JSON.stringify({amount:selected.price,content,method:"Banking",metadata:{type:"key",category,duration_days:days}})});const result=await response.json();if(!response.ok||!result.success){setNote(result.error||"Không thể tạo giao dịch.");return}setShowPaymentOptions(false);const expiry=Math.floor(Date.now()/1000)+600;router.push(`/payment?amount=${selected.price}&content=${content}&method=Banking&expiry=${expiry}&txId=${result.id}`)}catch{setNote("Máy chủ chưa phản hồi. Vui lòng thử lại.")}finally{setBusy(null)}}
  return <main className="min-h-screen bg-[var(--background)] px-4 pb-16 pt-6 sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl">
    {/* Hero mua key: nền trời sao như các tab acc game; KHÔNG còn breadcrumb
        trong trang (Topbar đã hiện "Trang chủ > Key"). */}
    <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
      <span aria-hidden className="meteor" style={{ right: "22%", animationDelay: "1s" }} />
      <span aria-hidden className="meteor" style={{ right: "54%", animationDelay: "2.7s" }} />
      <span aria-hidden className="fx-star" style={{ top: "18%", right: "9%", fontSize: 13, animationDelay: ".4s" }} />
      <span aria-hidden className="fx-star" style={{ top: "66%", right: "32%", fontSize: 9, animationDelay: "1.3s" }} />
      <div className="stagger relative flex flex-wrap items-end justify-between gap-5 p-6 sm:p-8">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]"><KeyRound size={13} /> License key</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl"><span className="fx-shimmer">Mua key</span></h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)] sm:text-base">Lấy key miễn phí, chọn gói VIP và kiểm tra trạng thái license ngay trên cùng một trang.</p>
        </div>
        <div className="flex flex-wrap gap-2"><a href="#lookup" className="chocode-btn fx-press">Kiểm tra key <ArrowRight size={16}/></a><Link href="/docs?article=key-activation" className="chocode-btn-secondary fx-press"><BookOpen size={16}/> Hướng dẫn kích hoạt</Link></div>
      </div>
    </header>

    <section className="mt-8" aria-labelledby="key-category-title">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="key-category-title" className="text-lg font-semibold">Chọn dịch vụ</h2>
      <div className="inline-flex gap-1 rounded-xl bg-[var(--surface)] p-1 ring-1 ring-[var(--border-strong)] shadow-[var(--elevation-card)]" role="group" aria-label="Chọn danh mục key">{([{id:"mod",label:"Mod Menu",icon:Smartphone},{id:"roblox",label:"Roblox Script",icon:Terminal}] as const).map(({id,label,icon:Icon})=><button key={id} type="button" aria-pressed={category===id} onClick={()=>{setCategory(id);setShortLink("")}} className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${category===id?"bg-[var(--primary)] text-white shadow-sm":"text-[var(--muted)] hover:bg-[var(--item-hover)] hover:text-[var(--foreground)]"}`}><Icon size={16}/>{label}</button>)}</div></div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <article className="chocode-card flex flex-col overflow-hidden">
          <div aria-hidden className="h-1 shrink-0 bg-gradient-to-r from-[#059669] to-[#0d9488]" />
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-strong)] bg-[var(--surface-hover)] px-5 py-4 sm:px-6"><div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--success-bg)] text-[var(--success)]"><Gift size={20}/></span><div className="min-w-0"><h3 className="font-semibold">Key dùng thử</h3><p className="text-xs text-[var(--muted)]">Miễn phí · dùng trong ngày</p></div></div><span className="chocode-badge shrink-0">Free / 24h</span></div>
          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <p className="text-2xl font-bold">0 ₫</p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Lấy key dùng trong ngày. Hoàn thành bước xác nhận của nhà cung cấp liên kết để nhận mã.</p>
            <ul className="mt-4 space-y-2 text-sm"><li className="flex items-center gap-2"><Check size={16} className="shrink-0 text-[var(--success)]"/> Hết hạn cuối ngày theo giờ Việt Nam</li><li className="flex items-center gap-2"><Check size={16} className="shrink-0 text-[var(--success)]"/> Phù hợp để trải nghiệm trước</li></ul>
            {shortLink?<a href={shortLink} target="_blank" rel="noreferrer" className="chocode-btn chocode-btn-lg mt-6 w-full">Tiếp tục nhận key <ArrowRight size={17}/></a>:<button type="button" onClick={getFree} disabled={busy!==null} className="chocode-btn chocode-btn-lg mt-6 w-full">{busy==="free"?<><LoaderCircle className="animate-spin" size={18}/> Đang tạo liên kết…</>:"Lấy key miễn phí"}<ArrowRight size={17}/></button>}
          </div>
        </article>

        <article className="chocode-card flex flex-col overflow-hidden ring-1 ring-[var(--border-focus)]">
          <div aria-hidden className="h-1 shrink-0 bg-gradient-to-r from-[#2563eb] via-[#7c3aed] to-[#2563eb]" />
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-strong)] bg-[var(--surface-hover)] px-5 py-4 sm:px-6"><div className="flex min-w-0 items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--primary)] text-white"><Crown size={20}/></span><div className="min-w-0"><h3 className="font-semibold">Key VIP</h3><p className="text-xs text-[var(--muted)]">Không qua liên kết rút gọn</p></div></div><span className="chocode-badge shrink-0">Premium</span></div>
          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <p className="text-sm leading-6 text-[var(--muted)]">Chọn thời hạn, thanh toán và nhận mã key sau khi giao dịch được xác nhận.</p>
            <fieldset className="mt-4"><legend className="text-sm font-medium">Thời hạn sử dụng</legend><div className="mt-2 grid grid-cols-2 gap-2" role="group" aria-label="Chọn thời hạn key">{packages.map(p=>{const active=days===p.days;return <button key={p.days} type="button" aria-pressed={active} onClick={()=>setDays(p.days)} className={`rounded-xl border p-3 text-left transition-all ${active?"border-[var(--border-focus)] bg-[var(--primary-light)] ring-2 ring-[var(--ring-focus)]":"border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--border-focus)]"}`}><span className="flex items-center justify-between text-sm font-semibold">{p.days} ngày {active&&<Check size={16} className="text-[var(--primary)]"/>}</span><span className="mt-0.5 block text-sm font-medium text-[var(--primary)]">{money(p.price)}</span></button>})}</div></fieldset>
            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-strong)] pt-4"><span className="flex items-center gap-2 text-sm text-[var(--muted)]"><Clock3 size={16}/> Tổng thanh toán</span><b className="text-xl font-bold">{money(selected.price)}</b></div>
            <button type="button" onClick={buyPremium} disabled={busy!==null} className="chocode-btn chocode-btn-lg mt-5 w-full">{busy==="premium"?<><LoaderCircle className="animate-spin" size={18}/> Đang tạo đơn…</>:"Mua key VIP"}<ArrowRight size={17}/></button>
          </div>
        </article>
      </div>
      {note&&<p role="status" aria-live="polite" className="mt-4 rounded-xl bg-[var(--surface)] px-4 py-3 text-sm font-medium ring-1 ring-[var(--border-strong)] shadow-[var(--elevation-card)]">{note}</p>}
    </section>

    {showPaymentOptions&&<div className="fixed inset-0 z-[100] grid place-items-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="key-payment-title"><section className="chocode-card w-full max-w-md p-6"><h2 id="key-payment-title" className="text-xl font-semibold">Chọn cách thanh toán</h2><p className="mt-1.5 text-sm text-[var(--muted)]">Gói {selected.days} ngày · {money(selected.price)}</p><p className="mt-4 rounded-xl bg-[var(--background)] px-4 py-3 text-sm ring-1 ring-[var(--border-strong)]">Số dư ví hiện tại: <b>{money(walletBalance)}</b></p>{walletBalance<selected.price&&<p className="mt-2 text-sm font-medium text-rose-600">Ví còn thiếu {money(selected.price-walletBalance)}.</p>}<button type="button" onClick={()=>void payPremium("wallet")} disabled={walletBalance<selected.price||busy==="premium"} className="chocode-btn chocode-btn-lg mt-5 w-full">Thanh toán bằng ví</button><button type="button" onClick={()=>void payPremium("banking")} disabled={busy==="premium"} className="chocode-btn-secondary mt-2.5 w-full">Chuyển khoản ngân hàng</button><button type="button" onClick={()=>setShowPaymentOptions(false)} disabled={busy==="premium"} className="chocode-btn-ghost mt-3 w-full">Để sau</button></section></div>}

    <section id="lookup" className="mt-10 scroll-mt-28"><KeyLookup/></section>
    <p className="mt-5 flex flex-wrap items-center gap-1.5 text-sm text-[var(--muted)]"><Mail size={15}/> Cần hỗ trợ? Liên hệ <a href="mailto:contact.gumballz@gmail.com" className="font-medium text-[var(--primary)] hover:underline">contact.gumballz@gmail.com</a> hoặc <Link href="/contact" className="font-medium text-[var(--primary)] hover:underline">trang liên hệ</Link>.</p>

    <section className="mt-6 grid gap-4 md:grid-cols-2">
      <div className="chocode-callout chocode-callout-info"><div className="flex items-center gap-2 font-semibold"><ShieldCheck size={18}/> Bảo vệ key</div><p className="mt-2 text-sm leading-6 text-[var(--muted)]">Không chia sẻ key công khai. Hệ thống có thể liên kết license với thiết bị khi kích hoạt.</p></div>
      <div className="chocode-card flex items-center justify-between gap-4 p-5"><div><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Cần hướng dẫn?</p><p className="mt-1 text-sm font-medium">Xem cách nhập và kích hoạt key.</p></div><Link href="/docs?article=key-activation" aria-label="Mở hướng dẫn kích hoạt key" className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--surface)] text-[var(--foreground)] ring-1 ring-[var(--border-strong)] transition-colors hover:bg-[var(--item-hover)]"><ArrowRight size={19}/></Link></div>
    </section>
  </div></main>;
}
