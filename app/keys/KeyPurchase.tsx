"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, Clock3, Crown, Gift, KeyRound, LoaderCircle, Mail, ShieldCheck, Zap } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { useLang, t, tf } from "@/app/components/language";
import Portal from "@/app/components/Portal";

const packages=[{days:1,price:2000},{days:7,price:12000},{days:30,price:50000},{days:365,price:500000}];
const money=(n:number)=>`${new Intl.NumberFormat("vi-VN").format(n)} ₫`;

// Trang mua key cho 1 loại cố định (Mod Menu hoặc Roblox): hero + thẻ dùng
// thử + thẻ VIP + hộp thoại thanh toán. Logic mua (buyPremium/payPremium,
// thử lại lấy key 2 lần, về /history khi không lấy được key) giữ y nguyên
// như trang /keys cũ — chỉ bỏ ô chọn danh mục (loại key cố định theo trang).
export default function KeyPurchase({ category }: { category: "mod" | "roblox" }){
  const router=useRouter();const lang=useLang();const [days,setDays]=useState(30);const [busy,setBusy]=useState<"free"|"premium"|null>(null);const [shortLink,setShortLink]=useState("");const [note,setNote]=useState("");const [walletBalance,setWalletBalance]=useState(0);const [showPaymentOptions,setShowPaymentOptions]=useState(false);const [accepted,setAccepted]=useState(false);
  const selected=packages.find(p=>p.days===days)||packages[2];
  const label=category==="mod"?"Mod Menu":"Roblox";
  const pagePath=category==="mod"?"/keys/mod-menu":"/keys/roblox";
  async function getFree(){setBusy("free");setNote("");setShortLink("");try{const response=await fetch("/api/keys/generate-free",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({type:category})});const result=await response.json();if(!response.ok||!result.success){setNote(result.error||t(lang,"keys.errFree"));return}setShortLink(result.shortLink)}catch{setNote(t(lang,"keys.errServer"))}finally{setBusy(null)}}
  async function buyPremium(){setBusy("premium");setNote("");try{const{data:sessionData}=await supabase.auth.getSession();if(!sessionData.session){router.push(`/login?next=${encodeURIComponent(pagePath)}`);return}const response=await fetch("/api/wallet",{headers:{Authorization:`Bearer ${sessionData.session.access_token}`},cache:"no-store"});const wallet=await response.json();if(!response.ok||!wallet.success){setNote(wallet.error||t(lang,"keys.errWallet"));return}setWalletBalance(Number(wallet.balance)||0);setAccepted(false);setShowPaymentOptions(true)}catch{setNote(t(lang,"keys.errWallet"))}finally{setBusy(null)}}
  async function payPremium(method:"wallet"|"banking"){setBusy("premium");setNote("");try{const{data:sessionData}=await supabase.auth.getSession();if(!sessionData.session){router.push(`/login?next=${encodeURIComponent(pagePath)}`);return}if(method==="wallet"){const response=await fetch("/api/keys/checkout-wallet",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${sessionData.session.access_token}`},body:JSON.stringify({category,durationDays:days})});const result=await response.json();if(!response.ok||!result.success){setNote(result.error||t(lang,"keys.errWalletPay"));return}setShowPaymentOptions(false);let issued=null;for(let attempt=0;attempt<2;attempt++){try{const check=await fetch(`/api/check-transaction?id=${encodeURIComponent(result.id)}`,{headers:{Authorization:`Bearer ${sessionData.session.access_token}`},cache:"no-store"});issued=await check.json()}catch{issued=null}if(issued&&issued.success&&issued.key)break;if(attempt===0)await new Promise(r=>setTimeout(r,1500))}if(issued&&issued.success&&issued.key){router.push(`/keys/claim?key=${encodeURIComponent(issued.key)}&txId=${encodeURIComponent(result.id)}`);return}router.push("/history");return}const content=`KEY${crypto.randomUUID().replaceAll("-","").slice(0,12).toUpperCase()}`;const response=await fetch("/api/create-transaction",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${sessionData.session.access_token}`},body:JSON.stringify({amount:selected.price,content,method:"Banking",metadata:{type:"key",category,duration_days:days}})});const result=await response.json();if(!response.ok||!result.success){setNote(result.error||t(lang,"keys.errTx"));return}setShowPaymentOptions(false);const expiry=Math.floor(Date.now()/1000)+600;router.push(`/payment?amount=${selected.price}&content=${content}&method=Banking&expiry=${expiry}&txId=${result.id}`)}catch{setNote(t(lang,"keys.errServer"))}finally{setBusy(null)}}
  return <main className="min-h-screen bg-[var(--background)] px-4 pb-16 pt-6 sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl">
    {/* Hero mua key: nền trời sao như các tab acc game; KHÔNG còn breadcrumb
        trong trang (Topbar đã hiện "Trang chủ > Key > …"). */}
    <header className="night-sky fx-bg-stars relative mt-5 overflow-hidden rounded-3xl border border-[var(--border-strong)] shadow-[var(--elevation-card)]">
      <span aria-hidden className="meteor" style={{ right: "22%", animationDelay: "1s" }} />
      <span aria-hidden className="meteor" style={{ right: "54%", animationDelay: "2.7s" }} />
      <span aria-hidden className="fx-star" style={{ top: "18%", right: "9%", fontSize: 13, animationDelay: ".4s" }} />
      <span aria-hidden className="fx-star" style={{ top: "66%", right: "32%", fontSize: 9, animationDelay: "1.3s" }} />
      <div className="stagger relative flex flex-wrap items-end justify-between gap-5 p-6 sm:p-8">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full bg-[var(--primary)] px-3 py-1 text-xs font-black uppercase tracking-wide text-white shadow-[var(--elevation-card)]"><KeyRound size={13} /> License key</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl"><span className="fx-shimmer">{label}</span></h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/80 sm:text-base">{t(lang,category==="mod"?"keys.modMenuDesc":"keys.robloxDesc")}</p>
          <ul className="mt-4 flex flex-wrap gap-2">
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/25"><Zap size={14} aria-hidden /> {tf(lang,"keys.fromPrice",{price:money(2000)})}</li>
            <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white ring-1 ring-white/25"><ShieldCheck size={14} aria-hidden /> {t(lang,"keys.trustOfficial")}</li>
          </ul>
        </div>
        <div className="flex flex-wrap gap-2"><Link href="/keys/activate" className="hub-btn fx-press">{t(lang,"keys.checkKey")} <ArrowRight size={16}/></Link><Link href="/docs?article=key-activation" className="hub-btn-secondary fx-press"><BookOpen size={16}/> {t(lang,"keys.activationGuide")}</Link></div>
      </div>
    </header>

    <section className="mt-8">
      <div className="stagger grid gap-4 lg:grid-cols-2">
        <article className="hub-card flex flex-col overflow-hidden">
          <div aria-hidden className="h-1.5 shrink-0 bg-[#00B4D8]" />
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-strong)] bg-[var(--surface-hover)] px-5 py-4 sm:px-6"><div className="flex min-w-0 items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--success-bg)] text-[var(--success)]"><Gift size={21}/></span><div className="min-w-0"><h3 className="text-lg font-semibold">{t(lang,"keys.trial")}</h3><p className="text-xs text-[var(--muted)]">{t(lang,"keys.trialSub")}</p></div></div><span className="hub-badge shrink-0">Free / 24h</span></div>
          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <p className="text-3xl font-black tracking-tight">0 ₫</p>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{t(lang,"keys.trialDesc")}</p>
            <ul className="mt-4 space-y-2 text-sm"><li className="flex items-center gap-2"><Check size={16} className="shrink-0 text-[var(--success)]"/> {t(lang,"keys.trialExpire")}</li><li className="flex items-center gap-2"><Check size={16} className="shrink-0 text-[var(--success)]"/> {t(lang,"keys.trialFit")}</li></ul>
            {shortLink?<a href={shortLink} target="_blank" rel="noreferrer" className="hub-btn hub-btn-lg mt-6 w-full">{t(lang,"keys.continueReceive")} <ArrowRight size={17}/></a>:<button type="button" onClick={getFree} disabled={busy!==null} className="hub-btn hub-btn-lg mt-6 w-full">{busy==="free"?<><LoaderCircle className="animate-spin" size={18}/> {t(lang,"keys.creatingLink")}</>:t(lang,"keys.getFreeKey")}<ArrowRight size={17}/></button>}
          </div>
        </article>

        <article className="hub-card flex flex-col overflow-hidden ring-1 ring-[#a855f7]/40">
          <div aria-hidden className="h-1.5 shrink-0 bg-[#a855f7]" />
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-strong)] bg-[var(--surface-hover)] px-5 py-4 sm:px-6"><div className="flex min-w-0 items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#a855f7] text-white"><Crown size={21}/></span><div className="min-w-0"><h3 className="text-lg font-semibold">{t(lang,"keys.vip")}</h3><p className="text-xs text-[var(--muted)]">{t(lang,"keys.vipSub")}</p></div></div><span className="hub-badge shrink-0">Premium</span></div>
          <div className="flex flex-1 flex-col p-5 sm:p-6">
            <p className="text-sm leading-6 text-[var(--muted)]">{t(lang,"keys.vipDesc")}</p>
            <fieldset className="mt-4"><legend className="text-sm font-medium">{t(lang,"keys.duration")}</legend><div className="mt-3 grid grid-cols-2 gap-2.5" role="group" aria-label={t(lang,"keys.durationAria")}>{packages.map(p=>{const active=days===p.days;const popular=p.days===30;return <button key={p.days} type="button" aria-pressed={active} onClick={()=>setDays(p.days)} className={`relative rounded-2xl border p-3.5 text-left transition-all ${active?(popular?"border-[#a855f7] bg-[#a855f7]/10 ring-2 ring-[#a855f7]/30":"border-[var(--border-focus)] bg-[var(--primary-light)] ring-2 ring-[var(--ring-focus)]"):"border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--border-focus)]"}`}>{popular&&<span className="absolute -top-2.5 right-2 rounded-full bg-[#a855f7] px-2 py-0.5 text-[11px] font-black text-white shadow-sm">{t(lang,"keys.mostPopular")}</span>}<span className="flex items-center justify-between text-sm font-semibold">{p.days===1?tf(lang,"keys.day",{n:p.days}):tf(lang,"keys.days",{n:p.days})} {active&&<Check size={16} className={popular?"text-[#a855f7]":"text-[var(--primary)]"}/>}</span><span className={`mt-0.5 block text-base font-bold ${popular?"text-[#a855f7]":"text-[var(--primary)]"}`}>{money(p.price)}</span><span className="mt-0.5 block text-xs font-medium text-[var(--muted)]">{tf(lang,"keys.perDay",{price:money(Math.round(p.price/p.days))})}</span></button>})}</div></fieldset>
            <div className="mt-5 flex items-center justify-between border-t border-[var(--border-strong)] pt-4"><span className="flex items-center gap-2 text-sm text-[var(--muted)]"><Clock3 size={16}/> {t(lang,"keys.totalPay")}</span><b className="text-2xl font-black tracking-tight">{money(selected.price)}</b></div>
            <button type="button" onClick={buyPremium} disabled={busy!==null} className="hub-btn hub-btn-lg mt-5 w-full">{busy==="premium"?<><LoaderCircle className="animate-spin" size={18}/> {t(lang,"keys.creatingOrder")}</>:t(lang,"keys.buyVip")}<ArrowRight size={17}/></button>
          </div>
        </article>
      </div>
      {note&&<p role="status" aria-live="polite" className="mt-4 rounded-xl bg-[var(--surface)] px-4 py-3 text-sm font-medium ring-1 ring-[var(--border-strong)] shadow-[var(--elevation-card)]">{note}</p>}
    </section>

    {showPaymentOptions&&<Portal><div className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="key-payment-title"><section className="hub-card w-full max-w-md p-6 sm:p-7">
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#a855f7] text-white"><Crown size={21}/></span>
        <div className="min-w-0">
          <h2 id="key-payment-title" className="text-xl font-bold">{t(lang,"keys.payTitle")}</h2>
          <p className="mt-1 inline-flex rounded-full bg-[var(--primary-light)] px-2.5 py-1 text-xs font-bold text-[var(--primary)]">{tf(lang,"keys.payPlan",{n:selected.days,amount:money(selected.price)})}</p>
        </div>
      </div>
      <p className="mt-5 rounded-xl bg-[var(--background)] px-4 py-3 text-sm ring-1 ring-[var(--border-strong)]">{t(lang,"keys.walletBalanceNow")} <b>{money(walletBalance)}</b></p>
      {walletBalance<selected.price&&<p className="mt-2 text-sm font-medium text-rose-600">{tf(lang,"keys.walletShort",{amount:money(selected.price-walletBalance)})}</p>}
      <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-xl bg-[var(--background)] px-4 py-3 text-sm font-medium text-foreground ring-1 ring-[var(--border-strong)]"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]" /><span>{t(lang,"purchase.agreeTerms")} <Link href="/terms" target="_blank" className="font-bold text-primary underline">{t(lang,"purchase.termsLink")}</Link>{t(lang,"purchase.agreeTermsPost")}</span></label>
      <button type="button" onClick={()=>void payPremium("wallet")} disabled={walletBalance<selected.price||busy==="premium"||!accepted} className="hub-btn hub-btn-lg mt-5 w-full">{t(lang,"keys.payWallet")}</button>
      <button type="button" onClick={()=>void payPremium("banking")} disabled={busy==="premium"||!accepted} className="hub-btn-secondary mt-2.5 w-full">{t(lang,"keys.payBank")}</button>
      <button type="button" onClick={()=>setShowPaymentOptions(false)} disabled={busy==="premium"} className="hub-btn-ghost mt-3 w-full">{t(lang,"keys.later")}</button>
    </section></div></Portal>}

    <p className="mt-5 flex flex-wrap items-center gap-1.5 text-sm text-[var(--muted)]"><Mail size={15}/> {t(lang,"keys.needHelp")} <a href="mailto:contact.gumballz@gmail.com" className="font-medium text-[var(--primary)] hover:underline">contact.gumballz@gmail.com</a> {t(lang,"keys.or")} <Link href="/contact" className="font-medium text-[var(--primary)] hover:underline">{t(lang,"keys.contactPage")}</Link>.</p>

    <section className="stagger mt-6 grid gap-4 md:grid-cols-2">
      <div className="hub-callout hub-callout-info"><div className="flex items-center gap-2 font-semibold"><ShieldCheck size={18}/> {t(lang,"keys.protectTitle")}</div><p className="mt-2 text-sm leading-6 text-[var(--muted)]">{t(lang,"keys.protectDesc")}</p></div>
      <div className="hub-card flex items-center justify-between gap-4 p-5"><div><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">{t(lang,"keys.needGuide")}</p><p className="mt-1 text-sm font-medium">{t(lang,"keys.guideDesc")}</p></div><Link href="/docs?article=key-activation" aria-label={t(lang,"keys.guideAria")} className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--surface)] text-[var(--foreground)] ring-1 ring-[var(--border-strong)] transition-colors hover:bg-[var(--item-hover)]"><ArrowRight size={19}/></Link></div>
    </section>
  </div></main>;
}
