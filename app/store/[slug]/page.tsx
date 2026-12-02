"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Check, ChevronLeft, ChevronRight, Download, Eye, ExternalLink, FileText, LoaderCircle, MessageCircle, PackageSearch, RotateCcw, ShieldCheck, ShoppingBag, Star, Store, Truck, Wallet, X } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import PurchaseSuccessDialog from "@/app/components/PurchaseSuccessDialog";
import Portal from "@/app/components/Portal";
import { useToast } from "../../components/Toast";
import { t, tf, useLang, type Lang } from "../../components/language";

/* ------------------------------------------------------------------ */
/* Restyle theo đúng /products/[id] gốc (chunk          */
/* page-a40186be8844c696): header breadcrumb text-xs + h1 text-xl      */
/* font-semibold + meta row, grid lg:grid-cols-3, media card           */
/* aspect-video, aside sticky (buy card + seller card), tab pill       */
/* Mô tả/Bảo hành, mục Đánh giá, related grid _Z 8 sản phẩm.           */
/* Logic giữ nguyên 100%: /api/products/[slug], checkout, ví, review   */
/* (toast "sắp mở" như cũ). Không có số lượng mua (API checkout của    */
/* GumballZ chỉ nhận productId), không có lịch sử mua theo sản phẩm    */
/* (không có API đó), không có rating (không có dữ liệu đánh giá).      */
/* ------------------------------------------------------------------ */

type Product = { id: string; title: string; slug: string; category: "tool" | "key" | "coiz" | "game_account"; account_sale_mode?: "single" | "mystery"; account_screenshots?: string[]; gallery_urls?: string[]; description: string; cover_image_url: string | null; demo_url: string | null; price_vnd: number; discount_percent: number; key_duration_days: number | null; stock_count: number | null; tags: string[]; highlights: string[]; is_featured: boolean; view_count: number; download_count: number; sales_count: number };
const money = (n: number, lang: Lang) => n === 0 ? t(lang, "store.free") : `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
const currency = (n: number) => `${new Intl.NumberFormat("vi-VN").format(n)} ₫`;
const categoryLabel = (c: Product["category"], lang: Lang): string => c === "game_account" ? t(lang, "store.detail.catGameAcc") : c === "tool" ? "Tool" : c === "key" ? "Key" : "Coiz";
const cardClass = "rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]";
const tabClass = "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-medium outline-none transition-colors";

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const lang = useLang();
  const router = useRouter(); const searchParams = useSearchParams();
  const { toast } = useToast();
  const [product, setProduct] = useState<Product | null>(null); const [loading, setLoading] = useState(true); const [loadError, setLoadError] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [showPaymentOptions, setShowPaymentOptions] = useState(false); const [walletBalance, setWalletBalance] = useState<number | null>(null); const [busy, setBusy] = useState(false); const [notice, setNotice] = useState(""); const [voucherCode, setVoucherCode] = useState("");
  const [purchaseSuccess, setPurchaseSuccess] = useState<null | { transactionId: string; amount: number; category: Product["category"] }>(null);
  // Mã đơn của tool đã mua (để hiện nút Tải xuống ngay, không cần F5).
  const [ownedTxId, setOwnedTxId] = useState<string | null>(null);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [tab, setTab] = useState<"desc" | "warranty">("desc");
  const [related, setRelated] = useState<Product[]>([]);
  const [reviewStars, setReviewStars] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const checkoutHandled = useRef(false);

  useEffect(() => { let active = true; void params.then(({ slug }) => fetch(`/api/products/${encodeURIComponent(slug)}`, { cache: "no-store" }).then(r => r.json()).then(result => { if (active && result.success) setProduct(result.data); else if (active) setLoadError(true); }).catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoading(false); })); return () => { active = false; }; }, [params]);
  useEffect(() => { setActiveImageIndex(0); }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    let active = true;
    void fetch("/api/products", { cache: "no-store" }).then(r => r.json()).then(d => {
      if (active && d.success) {
        const all = (d.data || []) as Product[];
        setRelated([...all.filter(p => p.category === product.category && p.id !== product.id), ...all.filter(p => p.category !== product.category && p.id !== product.id)].slice(0, 8));
      }
    }).catch(() => {});
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      try {
        const res = await fetch("/api/wallet", { headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: "no-store" });
        const w = await res.json();
        if (active && res.ok && w.success) setWalletBalance(Number(w.balance) || 0);
      } catch { /* ẩn số dư khi không tải được */ }
      // Tool đã mua từ trước thì hiện nút Tải xuống thay vì nút mua.
      try {
        const res = await fetch("/api/products/purchased", { headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: "no-store" });
        const d = await res.json();
        if (active && d.success && d.downloads?.[product.id]) setOwnedTxId(String(d.downloads[product.id]));
      } catch { /* chưa mua thì giữ nút mua */ }
    })();
    return () => { active = false; };
  }, [product]);

  const checkout = useCallback(async (p: Product, paymentMethod: "wallet" | "banking") => {
    setNotice(""); setBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) { router.push(`/login?next=${encodeURIComponent(`/store/${p.slug}?checkout=1`)}`); return; }
      const accessToken = sessionData.session.access_token;
      const response = await fetch("/api/products/checkout", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` }, body: JSON.stringify({ productId: p.id, paymentMethod, voucherCode }) });
      const order = await response.json();
      if (!response.ok || !order.success) { setNotice(order.error || t(lang, "store.checkoutFail")); return; }
      setShowPaymentOptions(false);
      if (order.paidWithWallet || order.free) {
        if (order.category === "key") {
          const check = await fetch(`/api/check-transaction?id=${encodeURIComponent(order.id)}`, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
          const issued = await check.json();
          if (issued.success && issued.key) { router.push(`/keys/claim?key=${encodeURIComponent(issued.key)}`); return; }
        }
        setOwnedTxId(order.id); setPurchaseSuccess({ transactionId: order.id, amount: typeof order.amount === "number" ? order.amount : 0, category: order.category || p.category }); return;
      }
      const expiry = Math.floor(Date.now() / 1000) + 600;
      router.push(`/payment?amount=${order.amount}&content=${encodeURIComponent(order.content)}&method=Banking&expiry=${expiry}&txId=${order.id}`);
    } catch { setNotice(t(lang, "store.serverNoReply")); } finally { setBusy(false); }
  }, [lang, router, voucherCode]);

  const downloadByTx = useCallback(async (transactionId: string) => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const response = await fetch(`/api/product-download?transactionId=${encodeURIComponent(transactionId)}`, { headers: { Authorization: `Bearer ${sessionData.session?.access_token || ""}` }, cache: "no-store" });
      const result = await response.json();
      if (result.success && result.url) window.location.assign(result.url);
      else setNotice(result.error || t(lang, "wallet.errDownload"));
    } catch { setNotice(t(lang, "wallet.errDownload")); }
  }, [lang]);

  const downloadPurchased = useCallback(async () => {
    if (!purchaseSuccess) return;
    await downloadByTx(purchaseSuccess.transactionId);
  }, [purchaseSuccess, downloadByTx]);

  const openPaymentOptions = useCallback(async (p: Product) => {
    setNotice("");
    if (p.category === "coiz") { router.push("/store/coiz"); return; }
    setAcceptedTerms(false);
    setBusy(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) { router.push(`/login?next=${encodeURIComponent(`/store/${p.slug}?checkout=1`)}`); return; }
      setShowPaymentOptions(true);
      const response = await fetch("/api/wallet", { headers: { Authorization: `Bearer ${sessionData.session.access_token}` }, cache: "no-store" });
      const wallet = await response.json();
      if (!response.ok || !wallet.success) { setNotice(wallet.error || t(lang, "store.walletFail")); return; }
      setWalletBalance(Number(wallet.balance) || 0);
    } catch { setNotice(t(lang, "store.walletFail")); } finally { setBusy(false); }
  }, [checkout, lang, router]);

  useEffect(() => {
    if (!loading && product && searchParams.get("checkout") === "1" && !checkoutHandled.current) { checkoutHandled.current = true; void openPaymentOptions(product); }
  }, [loading, openPaymentOptions, product, searchParams]);

  if (loading) return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <div className="flex flex-col gap-6" role="status" aria-label={t(lang, "store.loading")}>
        <div className="flex flex-col gap-2">
          <div className="h-4 w-40 animate-pulse rounded-lg bg-skeleton" />
          <div className="h-7 w-3/4 animate-pulse rounded-lg bg-skeleton" />
          <div className="h-4 w-1/2 animate-pulse rounded-lg bg-skeleton" />
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className={`${cardClass} overflow-hidden lg:col-span-2`}><div className="aspect-video animate-pulse bg-skeleton" /></div>
          <div className={`${cardClass} flex flex-col gap-4 p-4 sm:p-5`}>
            <div className="h-8 w-32 animate-pulse rounded-lg bg-skeleton" />
            <div className="h-11 animate-pulse rounded-lg bg-skeleton" />
            <div className="h-11 animate-pulse rounded-lg bg-skeleton" />
            <div className="h-4 w-2/3 animate-pulse rounded-lg bg-skeleton" />
          </div>
          <div className={`${cardClass} flex flex-col gap-3 p-4 sm:p-5 lg:col-span-2`}>
            <div className="h-4 w-full animate-pulse rounded-lg bg-skeleton" />
            <div className="h-4 w-full animate-pulse rounded-lg bg-skeleton" />
            <div className="h-4 w-2/3 animate-pulse rounded-lg bg-skeleton" />
          </div>
        </div>
      </div>
    </main>
  );
  if (loadError && !product) return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <div className={`${cardClass} flex flex-wrap items-center gap-3 p-4 sm:p-5`}>
        <p className="min-w-0 flex-1 text-sm text-muted">{t(lang, "store.detail.loadFail")}</p>
        <button type="button" onClick={() => window.location.reload()} className="neo-button-secondary"><RotateCcw size={16} aria-hidden="true" />{t(lang, "store.retry")}</button>
      </div>
    </main>
  );
  if (!product) return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <div className={`${cardClass} flex flex-col items-center gap-2 p-10 text-center`}>
        <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted"><PackageSearch size={24} aria-hidden="true" /></span>
        <h1 className="mt-2 text-lg font-semibold text-foreground">{t(lang, "store.detail.notFound")}</h1>
        <p className="text-sm text-muted">{t(lang, "store.detail.notFoundHint")}</p>
        <Link href="/store" className="neo-button-secondary mt-3">{t(lang, "store.detail.back")}</Link>
      </div>
    </main>
  );

  const inStock = product.stock_count === null || product.stock_count > 0;
  const productImages = [product.cover_image_url, ...(product.gallery_urls || []), ...((product.account_screenshots || []).filter(u => !(product.gallery_urls || []).includes(u)))].filter((url): url is string => Boolean(url));
  const activeImage = productImages[activeImageIndex];
  const price = Math.round(product.price_vnd * (100 - (product.discount_percent || 0)) / 100);
  const tagline = product.description.length > 160 ? `${product.description.slice(0, 160).trimEnd()}…` : product.description;
  const stockLabel = !inStock ? t(lang, "store.outOfStock") : product.stock_count === null || product.stock_count >= 999 ? t(lang, "store.detail.inStock") : tf(lang, "store.detail.stockLeftN", { n: product.stock_count });

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-6">
      <div className="flex flex-col gap-6">
        <header className="flex min-w-0 flex-col gap-2">
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
            <Link href="/store" className="shrink-0 hover:text-foreground hover:underline">{t(lang, "store.detail.breadcrumb")}</Link>
            <span aria-hidden="true">/</span>
            <span className="min-w-0 truncate">{categoryLabel(product.category, lang)}</span>
          </nav>
          <h1 className="text-balance text-xl font-semibold text-foreground">{product.title}</h1>
          {tagline && <p className="text-sm text-muted [text-wrap:pretty]">{tagline}</p>}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1"><Eye size={15} aria-hidden="true" /> {tf(lang, "store.views", { n: (product.view_count || 0).toLocaleString("vi-VN") })}</span>
            <span className="tabular-nums">{tf(lang, "store.detail.sold", { n: product.sales_count || 0 })}</span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-bg px-2 py-1 text-xs font-medium text-neutral"><Truck size={14} aria-hidden="true" />{t(lang, "store.detail.instant")}</span>
            {product.demo_url && <a href={product.demo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline"><ExternalLink size={14} aria-hidden="true" />{t(lang, "store.viewDemo")}</a>}
          </div>
        </header>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3 lg:grid-rows-[auto_1fr]">
          <section aria-label={t(lang, "store.detail.imagesLabel")} className="flex min-w-0 flex-col gap-3 lg:col-span-2">
            <div className={`${cardClass} overflow-hidden`}>
              <div className="relative aspect-video w-full bg-secondary">
                {activeImage ? <img key={activeImage} src={activeImage} alt={product.title} className="absolute inset-0 size-full object-cover" /> : <span className="absolute inset-0 grid place-items-center text-muted"><Store size={32} aria-hidden="true" /></span>}
                {product.discount_percent > 0 ? <span className="absolute left-3 top-3 inline-flex h-6 items-center rounded-lg bg-surface px-2 text-xs font-medium text-foreground shadow-[var(--elevation-card)]">-{product.discount_percent}%</span> : product.is_featured ? <span className="absolute left-3 top-3 inline-flex h-6 items-center rounded-lg bg-surface px-2 text-xs font-medium text-foreground shadow-[var(--elevation-card)]">HOT</span> : null}
                {productImages.length > 1 && (
                  <>
                    <button type="button" onClick={() => setActiveImageIndex(index => (index - 1 + productImages.length) % productImages.length)} aria-label={t(lang, "store.detail.prevImg")} className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-border-strong bg-white/90 text-primary shadow-lg transition hover:scale-105"><ChevronLeft size={22} /></button>
                    <button type="button" onClick={() => setActiveImageIndex(index => (index + 1) % productImages.length)} aria-label={t(lang, "store.detail.nextImg")} className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-border-strong bg-white/90 text-primary shadow-lg transition hover:scale-105"><ChevronRight size={22} /></button>
                    <span className="absolute bottom-3 right-3 rounded-full bg-black/85 px-3 py-1 text-xs font-bold text-white">{activeImageIndex + 1} / {productImages.length}</span>
                  </>
                )}
              </div>
            </div>
            {productImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto" role="tablist" aria-label={t(lang, "store.detail.imagesLabel")}>
                {productImages.map((url, index) => (
                  <button key={`${url}-${index}`} type="button" role="tab" aria-selected={activeImageIndex === index} aria-label={tf(lang, "store.detail.viewImgN", { n: index + 1 })} onClick={() => setActiveImageIndex(index)} className={`size-[4.5rem] shrink-0 overflow-hidden rounded-xl border-2 bg-surface transition sm:size-20 ${activeImageIndex === index ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}>
                    <img src={url} alt="" loading="lazy" className="size-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <aside aria-label={t(lang, "store.detail.buyLabel")} className="min-w-0 lg:row-span-2 lg:self-stretch">
            <div className="flex flex-col gap-3 lg:sticky lg:top-20">
              <div className={`${cardClass} flex flex-col gap-4 p-4 sm:p-5`}>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-muted">{t(lang, "store.detail.walletPrice")}</span>
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-xl font-semibold tabular-nums text-foreground sm:text-2xl">{money(price, lang)}</span>
                    {product.discount_percent > 0 && <><del className="text-sm font-medium tabular-nums text-muted">{money(product.price_vnd, lang)}</del><span className="rounded bg-red-100 px-2 py-1 text-xs font-bold text-red-700">-{product.discount_percent}%</span></>}
                  </div>
                  <div><span className={`inline-flex h-6 items-center rounded-lg px-2 text-xs font-medium tabular-nums ${inStock ? "bg-success-bg text-success" : "bg-danger-bg text-danger"}`}>{stockLabel}</span></div>
                </div>
                {product.category === "key" && product.key_duration_days && <p className="border-t border-border pt-4 text-sm text-muted">{t(lang, "store.detail.durationLabel")} <b className="font-medium text-foreground">{tf(lang, "store.detail.durationDays", { n: product.key_duration_days })}</b></p>}
                <div className="flex flex-col gap-3 border-t border-border pt-4">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-muted">{t(lang, "store.detail.walletAvail")}</span>
                    <span className="font-medium tabular-nums text-foreground">{walletBalance === null ? t(lang, "store.detail.loginToSee") : currency(walletBalance)}</span>
                  </div>
                  {product.category === "tool" && ownedTxId ? (
                    <button type="button" onClick={() => void downloadByTx(ownedTxId)} disabled={busy} className="neo-button w-full disabled:opacity-50">
                      {busy ? <><LoaderCircle className="animate-spin" size={18} /> {t(lang, "store.downloading")}</> : <><Download size={18} aria-hidden="true" /><span>{t(lang, "store.download")}</span></>}
                    </button>
                  ) : (
                    <>
                      <button type="button" onClick={() => void openPaymentOptions(product)} disabled={!inStock || busy} className="neo-button w-full disabled:opacity-50">
                        {busy ? <><LoaderCircle className="animate-spin" size={18} /> {t(lang, "store.detail.preparing")}</> : <><Wallet size={18} aria-hidden="true" /><span>{product.price_vnd === 0 ? t(lang, "store.detail.getProduct") : t(lang, "store.detail.payWalletBtn")}</span></>}
                      </button>
                      <button type="button" onClick={() => void openPaymentOptions(product)} disabled={!inStock || busy} className="neo-button-secondary w-full disabled:opacity-50">
                        {t(lang, "store.buyNow")} <ArrowUpRight size={17} />
                      </button>
                    </>
                  )}
                  <ul className="flex flex-col gap-1.5 text-xs text-muted">
                    <li className="flex items-center gap-1.5"><Wallet size={16} className="shrink-0" aria-hidden="true" /><span>{t(lang, "store.detail.payWalletInfo")}</span></li>
                    <li className="flex items-center gap-1.5"><Truck size={16} className="shrink-0" aria-hidden="true" /><span>{t(lang, "store.detail.receiveNow")}</span></li>
                  </ul>
                </div>
                {notice && <p role="status" className="rounded-xl bg-background p-3 text-sm font-medium text-primary">{notice}</p>}
              </div>

              <div className={`${cardClass} flex flex-col gap-3 p-4 transition-shadow hover:shadow-[var(--elevation-card-hover)] sm:p-5`}>
                <Link href="/store" className="group flex flex-col gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-focus">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-lg font-semibold text-white">G</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h2 className="truncate text-base font-semibold text-foreground">GumballZ Hub</h2>
                        <ShieldCheck size={16} className="shrink-0 text-primary" aria-hidden="true" />
                      </div>
                      <p className="text-xs text-muted">{t(lang, "store.detail.officialShop")}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span />
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">{t(lang, "store.detail.viewShop")} <ChevronRight size={16} className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transform-none" aria-hidden="true" /></span>
                  </div>
                  <dl className="flex flex-col gap-2 border-t border-border pt-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">{t(lang, "store.detail.soldThis")}</dt>
                      <dd className="font-medium tabular-nums text-foreground">{product.sales_count || 0}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted">{t(lang, "store.detail.productViews")}</dt>
                      <dd className="font-medium tabular-nums text-foreground">{(product.view_count || 0).toLocaleString("vi-VN")}</dd>
                    </div>
                  </dl>
                </Link>
                <Link href="/contact" className="neo-button-secondary w-full"><MessageCircle size={16} aria-hidden="true" /><span>{t(lang, "store.detail.msgSeller")}</span></Link>
              </div>
            </div>
          </aside>

          <div className="flex min-w-0 flex-col gap-6 lg:col-span-2">
            <section aria-label={t(lang, "store.detail.descWarranty")} className={`${cardClass} flex flex-col gap-4 p-4 sm:p-5`}>
              <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label={t(lang, "store.detail.infoLabel")}>
                <button type="button" role="tab" aria-selected={tab === "desc"} onClick={() => setTab("desc")} className={`${tabClass} ${tab === "desc" ? "bg-secondary text-foreground" : "text-muted hover:bg-item-hover hover:text-foreground"}`}><FileText size={16} aria-hidden="true" /><span>{t(lang, "store.detail.descTab")}</span></button>
                <button type="button" role="tab" aria-selected={tab === "warranty"} onClick={() => setTab("warranty")} className={`${tabClass} ${tab === "warranty" ? "bg-secondary text-foreground" : "text-muted hover:bg-item-hover hover:text-foreground"}`}><ShieldCheck size={16} aria-hidden="true" /><span>{t(lang, "store.detail.warrantyTab")}</span></button>
              </div>
              {tab === "desc" ? (
                <div className="flex flex-col gap-4 text-sm leading-relaxed text-foreground">
                  <p className="whitespace-pre-line break-words">{product.description}</p>
                  {product.highlights?.length > 0 && (
                    <div className="flex flex-col gap-2 border-t border-border pt-4">
                      <h3 className="text-sm font-medium text-foreground">{t(lang, "store.detail.benefits")}</h3>
                      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {product.highlights.map((item, index) => (
                          <li key={index} className="flex items-start gap-2 text-sm text-foreground"><Check size={16} className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" /><span className="min-w-0 break-words">{item}</span></li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {(product.tags || []).length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {product.tags.map(tag => <span key={tag} className="rounded-full border border-border-strong bg-background px-3 py-1 text-xs font-medium text-muted">{tag}</span>)}
                    </div>
                  )}
                  {product.category === "game_account" && (
                    <p className="rounded-xl bg-background p-3.5 text-sm font-medium">
                      {product.account_sale_mode === "mystery" ? t(lang, "store.detail.mysteryNote") : t(lang, "store.detail.singleNote")}
                    </p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-3 text-sm leading-relaxed text-foreground">
                  <h2 className="text-lg font-semibold text-foreground">{t(lang, "store.detail.warrantyTitle")}</h2>
                  <p className="text-muted">{t(lang, "store.detail.warrantyEmpty")}</p>
                </div>
              )}
            </section>

            <section aria-label={t(lang, "store.detail.reviews")} className={`${cardClass} flex flex-col gap-4 p-4 sm:p-5`}>
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <h2 className="text-lg font-semibold text-foreground">{t(lang, "store.detail.reviews")}</h2>
                <p className="inline-flex items-center gap-1.5 text-sm text-muted"><Star size={16} className="text-amber-400" aria-hidden="true" /><span>{t(lang, "store.detail.noReviews")}</span></p>
              </div>
              <div className="flex flex-col gap-3 border-t border-border pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-foreground">{t(lang, "store.detail.writeReview")}</span>
                  <div className="flex items-center" role="radiogroup" aria-label={t(lang, "store.detail.starsLabel")}>
                    {[1, 2, 3, 4, 5].map(s => (
                      <button key={s} type="button" role="radio" aria-checked={reviewStars === s} aria-label={tf(lang, "store.detail.starN", { n: s })} onClick={() => setReviewStars(s)} className="grid size-8 cursor-pointer place-items-center rounded-lg outline-none transition-colors hover:bg-item-hover">
                        <Star size={20} className={s <= reviewStars ? "fill-amber-400 text-amber-400" : "text-skeleton"} />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea value={reviewText} onChange={e => setReviewText(e.target.value)} rows={2} placeholder={t(lang, "store.detail.reviewPh")} aria-label={t(lang, "store.detail.reviewLabel")} className="min-h-20 w-full resize-y rounded-xl border border-border-strong bg-background px-4 py-3 text-sm leading-6 text-foreground outline-none placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus" />
                <div className="flex justify-end">
                  <button type="button" disabled={!reviewText.trim()} onClick={() => { setReviewText(""); toast(t(lang, "store.detail.reviewSoon"), { kind: "info", message: t(lang, "store.detail.reviewSoonMsg") }); }} className="neo-button-secondary h-11 md:h-10 disabled:opacity-40">
                    {t(lang, "store.detail.sendReview")}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>

        {related.length > 0 && (
          <section aria-label={t(lang, "store.detail.related")} className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-foreground">{t(lang, "store.detail.related")}</h2>
              <span className="shrink-0 text-sm tabular-nums text-muted">{tf(lang, "store.productsCount", { n: related.length })}</span>
            </div>
            <div className="stagger mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {related.map(p => {
                const pInStock = p.stock_count === null || p.stock_count > 0;
                return (
                  <article key={p.id} className={`${cardClass} group relative flex min-w-0 flex-col overflow-hidden transition-shadow duration-300 hover:shadow-[var(--elevation-card-hover)]`}>
                    <div className="relative aspect-[16/10] overflow-hidden bg-secondary">
                      {p.cover_image_url ? <img src={p.cover_image_url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none" /> : <span className="absolute inset-0 grid place-items-center text-muted"><Store size={24} aria-hidden="true" /></span>}
                      {p.discount_percent > 0 && <span className="absolute left-2 top-2 inline-flex h-6 items-center rounded-lg bg-surface px-2 text-xs font-medium text-foreground shadow-[var(--elevation-card)]">-{p.discount_percent}%</span>}
                    </div>
                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-base font-semibold tabular-nums text-foreground">{money(Math.round(p.price_vnd * (100 - (p.discount_percent || 0)) / 100), lang)}</span>
                        {p.discount_percent > 0 && <del className="shrink-0 text-xs font-medium tabular-nums text-muted">{money(p.price_vnd, lang)}</del>}
                      </div>
                      <h3 className="mt-1 line-clamp-2 min-h-10 text-sm text-foreground [text-wrap:pretty]">
                        <Link href={`/store/${p.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:underline focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus">{p.title}</Link>
                      </h3>
                      <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                        <span className="min-w-0 flex-1 truncate">{categoryLabel(p.category, lang)}</span>
                        <span className="shrink-0 tabular-nums">{pInStock ? tf(lang, "store.detail.sold", { n: p.sales_count || 0 }) : t(lang, "store.outOfStock")}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {showPaymentOptions && (
        <Portal><div className="fixed inset-0 z-[100] grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-labelledby="product-payment-title">
          <section className="w-full max-w-md rounded-2xl border border-border-strong bg-surface p-6 shadow-[var(--elevation-popover)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-primary">{t(lang, "store.checkoutTitle")}</p>
                <h2 id="product-payment-title" className="mt-1 text-xl font-semibold text-foreground">{product.price_vnd === 0 ? t(lang, "store.getFree") : t(lang, "store.checkoutMethod")}</h2>
              </div>
              <button type="button" onClick={() => setShowPaymentOptions(false)} aria-label={t(lang, "store.close")} className="rounded-lg p-2 text-muted hover:bg-surface-hover"><X size={19} /></button>
            </div>
            <p className="mt-4 text-sm font-medium text-foreground">{product.title} · {money(price, lang)}</p>
            {product.price_vnd > 0 && <label className="mt-3 block text-sm font-medium text-foreground">Voucher code<input value={voucherCode} onChange={e => setVoucherCode(e.target.value.toUpperCase())} maxLength={32} className="neo-field mt-1 w-full" placeholder="Enter a code" /></label>}
            {product.price_vnd > 0 && <p className="mt-3 rounded-xl bg-background p-3 text-sm font-medium text-foreground">{tf(lang, "store.walletBalance", { amount: walletBalance === null ? "—" : currency(walletBalance) })}</p>}
            {walletBalance !== null && walletBalance < price && <p className="mt-2 text-sm font-medium text-danger">{tf(lang, "store.walletShort", { amount: money(price - walletBalance, lang) })}</p>}
            {notice && <p role="status" className="mt-3 rounded-xl bg-background p-3 text-sm font-medium text-primary">{notice}</p>}
            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm font-medium text-foreground"><input type="checkbox" checked={acceptedTerms} onChange={e => setAcceptedTerms(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]" /><span>{t(lang, "purchase.agreeTerms")} <Link href="/terms" target="_blank" className="font-bold text-primary underline">{t(lang, "purchase.termsLink")}</Link>{t(lang, "purchase.agreeTermsPost")}</span></label>
            {product.price_vnd > 0 && <button type="button" onClick={() => void checkout(product, "wallet")} disabled={busy || !acceptedTerms} className="neo-button mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50">{busy ? <><LoaderCircle size={17} className="animate-spin" /> {t(lang, "store.processing")}</> : t(lang, "store.payWallet")}</button>}
            {product.price_vnd === 0 ? (
              <button type="button" onClick={() => void checkout(product, "banking")} disabled={busy || !acceptedTerms} className="neo-button mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50">{busy ? <><LoaderCircle size={17} className="animate-spin" /> {t(lang, "store.processing")}</> : t(lang, "store.getFree")}</button>
            ) : (
              <button type="button" onClick={() => void checkout(product, "banking")} disabled={busy || !acceptedTerms} className="neo-button-secondary mt-3 w-full">{t(lang, "store.payBank")}</button>
            )}
            <button type="button" onClick={() => setShowPaymentOptions(false)} disabled={busy} className="mt-4 w-full text-sm font-medium text-muted underline">{t(lang, "store.later")}</button>
          </section>
        </div></Portal>
      )}

      {purchaseSuccess && <PurchaseSuccessDialog open={!!purchaseSuccess} onClose={() => setPurchaseSuccess(null)} amount={purchaseSuccess.amount} download={purchaseSuccess.category === "tool" ? { label: t(lang, "purchase.downloadNow"), onDownload: () => void downloadPurchased() } : null} />}
    </main>
  );
}
