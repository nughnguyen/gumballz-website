"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Box, Check, ChevronLeft, ChevronRight, CircleHelp, Download, ExternalLink, Eye, KeyRound, LayoutGrid, List, LoaderCircle, PackageSearch, Plus, RotateCcw, Search, ShoppingBag, Store, WalletCards, X } from "lucide-react";
import { supabase } from "@/app/utils/supabaseClient";
import { t, tf, useLang, type Lang } from "../components/language";
import HeroCarousel, { type HeroSlide } from "../components/HeroCarousel";
import PurchaseSuccessDialog from "../components/PurchaseSuccessDialog";
import Portal from "../components/Portal";
import RecentSales from "./RecentSales";

/* ------------------------------------------------------------------ */
/* Restyle theo đúng /products gốc (chunk page-16d16dff, */
/* card r4 + grid _Z trong chunk 2236, hero .hs 3 slide):               */
/*  - hero carousel .hs (violet/blue/sky), search + select danh mục +  */
/*    nút Đăng bán, hàng đếm + select sắp xếp + toggle lưới/danh sách  */
/*  - lưới "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3        */
/*    2xl:grid-cols-4", phân trang 8/trang, card r4 (giá trên, tên,    */
/*    meta người bán + tồn kho/đã bán, nút Mua ngay w-full).            */
/*  - shadow-card/ring-card chưa có trong globals.css nên dùng          */
/*    shadow-[var(--elevation-card)] / ring-[var(--card-ring)].        */
/* Logic/dữ liệu giữ nguyên 100%: /api/products, checkout, tải xuống.  */
/* ------------------------------------------------------------------ */

type Category = "all" | "tool" | "key" | "coiz";
type Product = { id: string; title: string; slug: string; category: Exclude<Category, "all">; description: string; cover_image_url: string | null; demo_url: string | null; price_vnd: number; discount_percent: number; key_duration_days: number | null; stock_count: number | null; tags: string[]; highlights: string[]; is_featured: boolean; view_count: number; download_count: number; sales_count: number; created_at?: string | null };
type SortId = "featured" | "bestseller" | "price_low" | "price_high" | "newest";
type ViewMode = "grid" | "list";

const PAGE_SIZE = 8;
const filters: { id: Category }[] = [{ id: "all" }, { id: "tool" }, { id: "key" }, { id: "coiz" }];
const sortOptions: { id: SortId }[] = [
  { id: "featured" },
  { id: "bestseller" },
  { id: "price_low" },
  { id: "price_high" },
  { id: "newest" },
];
function filterLabel(lang: Lang, id: Category): string {
  if (id === "all") return t(lang, "home.catAll");
  return categoryLabel[id];
}
function sortLabel(lang: Lang, id: SortId): string {
  if (id === "featured") return t(lang, "home.sortFeatured");
  if (id === "bestseller") return t(lang, "home.sortBest");
  if (id === "price_low") return t(lang, "home.sortPriceAsc");
  if (id === "price_high") return t(lang, "home.sortPriceDesc");
  return t(lang, "home.sortNewest");
}
const categoryLabel: Record<Exclude<Category, "all">, string> = { tool: "Tool", key: "Key", coiz: "Coiz" };
const money = (amount: number, lang: Lang) => amount === 0 ? t(lang, "store.free") : `${new Intl.NumberFormat("vi-VN").format(amount)} ₫`;
const currency = (amount: number) => `${new Intl.NumberFormat("vi-VN").format(amount)} ₫`;
const finalPrice = (p: Product) => Math.round(p.price_vnd * (100 - (p.discount_percent || 0)) / 100);

/* Hero .hs cho /store — copy 3 slide của /products gốc, chỉ đổi tên
   thương hiệu + nội dung thành GumballZ thật (không bịa giá/sản phẩm).
   Màu RIÊNG của cửa hàng: hs-amber / hs-rose /
   hs-emerald — CSS ở app/store-hero-draft.css, coordinator gộp vào
   globals.css lúc cuối; hero trang chủ giữ nguyên hs-blue/violet/sky. */
type HeroStep = { icon: ReactNode; title: string; from: string; to: string; href: string };
function HxStep({ step, cls }: { step: HeroStep; cls: string }) {
  return (
    <a className={`hx-step ${cls}`} href={step.href}>
      <span className="hx-ic">{step.icon}</span>
      <b className="hx-h">{step.title}</b>
      <span className="hx-mini">
        <span className="hx-lb">
          <span className="hx-a">{step.from}<span className="hx-dots"><i /><i /><i /></span></span>
          <span className="hx-b"><Check size={11} strokeWidth={3} />{step.to}</span>
        </span>
        <span className="hx-bar"><i /></span>
      </span>
    </a>
  );
}
function HxArt({ steps, core }: { steps: [HeroStep, HeroStep, HeroStep]; core: ReactNode }) {
  return (
    <div className="hx-art" aria-hidden="true">
      <div className="hx-in">
        <HxStep step={steps[0]} cls="hx-s1" />
        <span className="hx-link hx-l1"><span className="hx-line"><i /></span><span className="hx-run"><i><img src="/icons/hero/coin.svg" width="20" height="20" decoding="async" alt="" /></i></span></span>
        <HxStep step={steps[1]} cls="hx-s2" />
        <span className="hx-link hx-l2"><span className="hx-line"><i /></span><span className="hx-run"><i><img src="/icons/hero/coin.svg" width="20" height="20" decoding="async" alt="" /></i></span></span>
        <HxStep step={steps[2]} cls="hx-s3" />
        <span className="hx-link hx-l3"><span className="hx-run"><i><img src="/icons/hero/coin.svg" width="20" height="20" decoding="async" alt="" /></i></span></span>
        {core}
      </div>
    </div>
  );
}
function GaugeCore({ href, id, rate, label, tagTop, tagMain, tagBottom, badge }: { href: string; id: string; rate: ReactNode; label: string; tagTop: string; tagMain: string; tagBottom: string; badge: string }) {
  return (
    <a className="hx-core" href={href}>
      <span className="hx-halo" aria-hidden="true" />
      <span className="hx-glow" aria-hidden="true" />
      <svg className="hx-gauge" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FFF4B8" /><stop offset=".45" stopColor="#FFD45C" /><stop offset="1" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="92" fill="none" stroke="#fff" strokeOpacity=".38" strokeWidth="2.4" strokeDasharray=".1 6.6" strokeLinecap="round" />
        <circle cx="100" cy="100" r="77" fill="rgba(20,6,50,.35)" stroke="#fff" strokeOpacity=".13" strokeWidth="13" />
        <circle className="hx-arc" cx="100" cy="100" r="77" fill="none" stroke={`url(#${id})`} strokeWidth="13" strokeLinecap="round" pathLength={100} strokeDasharray="100" transform="rotate(-90 100 100)" />
      </svg>
      <span className="hx-rc">
        <span className="hx-rc-ic"><img src="/icons/hero/chart-increasing.svg" width="34" height="34" decoding="async" alt="" /></span>
        <b className="hx-rate">{rate}</b>
        <span className="hx-rl">{label}</span>
      </span>
      <span className="hx-shock" aria-hidden="true" />
      <i className="hx-tw hx-tw1" /><i className="hx-tw hx-tw2" /><i className="hx-tw hx-tw3" /><i className="hx-tw hx-tw4" /><i className="hx-tw hx-tw5" />
      <span className="hx-tag"><small>{tagTop}</small><b>{tagMain}</b><small>{tagBottom}</small></span>
      <span className="hx-badge"><i />{badge}</span>
    </a>
  );
}
const STORE_SLIDES: HeroSlide[] = [
  {
    theme: "hs-amber",
    kicker: "GUMBALLZ MARKETPLACE • KHO SẢN PHẨM SỐ 24/7",
    title: <>Chợ Tool, Key &amp; Coiz,<br /><em>bàn giao tức thì</em></>,
    desc: <>Mua tool, license key và Coiz. Thanh toán bằng số dư ví, hệ thống tự động xuất key &amp; link tải ngay lập tức.</>,
    ctaPrimary: { label: "Đăng bán sản phẩm", href: "/my-shop" },
    ctaSecondary: { label: "Nạp tiền vào ví", href: "/account" },
    points: ["Xuất kho tự động 0.5s", "Giữ tiền bảo vệ người mua", "Lỗi hoàn tiền tự động"],
    art: (
      <HxArt
        steps={[
          { icon: <img src="/icons/hero/laptop.svg" width="34" height="34" decoding="async" alt="" />, title: "Chọn sản phẩm", from: "Đang kiểm tra kho", to: "Còn hàng • Sạch 100%", href: "/store" },
          { icon: <img src="/icons/hero/money-bag.svg" width="34" height="34" decoding="async" alt="" />, title: "Thanh toán số dư ví", from: "Đang trừ ví tự động", to: "Đã bảo vệ Escrow", href: "/account" },
          { icon: <img src="/icons/hero/wrapped-gift.svg" width="34" height="34" decoding="async" alt="" />, title: "Xuất Link tải & Key", from: "Đang xuất tài nguyên", to: "Bàn giao trong 0.5s", href: "/history" },
        ]}
        core={<GaugeCore href="/store" id="gzStoreGauge1" rate={<>99.9<small>%</small></>} label="Uptime hệ thống" tagTop="Hỗ trợ" tagMain="24/7" tagBottom="Kỹ thuật" badge="Bảo hành uy tín" />}
      />
    ),
  },
  {
    theme: "hs-rose",
    kicker: "GUMBALLZ MARKETPLACE • KEY BẢN QUYỀN & TÀI KHOẢN GAME",
    title: <>Key bản quyền, tài khoản game<br /><em>bảo hành uy tín</em></>,
    desc: <>Kho key bản quyền, tài khoản game và Coiz chính chủ. Kích hoạt tự động, lỗi hoàn tiền thẳng về ví.</>,
    ctaPrimary: { label: "Xem tài khoản game", href: "/store/acc-game" },
    ctaSecondary: { label: "Nạp Coiz", href: "/store/coiz" },
    points: ["Kích hoạt tự động", "Lỗi hoàn tiền về ví", "Bảo hành uy tín"],
    art: (
      <HxArt
        steps={[
          { icon: <img src="/icons/hero/key.svg" width="34" height="34" decoding="async" alt="" />, title: "Chọn Key / Tài khoản", from: "Đang kiểm tra kho", to: "Còn hàng • Sạch 100%", href: "/store" },
          { icon: <img src="/icons/hero/money-bag.svg" width="34" height="34" decoding="async" alt="" />, title: "Thanh toán số dư ví", from: "Đang trừ ví tự động", to: "Đã bảo vệ Escrow", href: "/account" },
          { icon: <img src="/icons/hero/clipboard.svg" width="34" height="34" decoding="async" alt="" />, title: "Nhận Key ngay", from: "Đang xuất tài nguyên", to: "Bàn giao trong 0.5s", href: "/history" },
        ]}
        core={<GaugeCore href="/store/acc-game" id="gzStoreGauge2" rate={<>24<small>/7</small></>} label="Giao hàng tự động" tagTop="Hỗ trợ" tagMain="24/7" tagBottom="Kỹ thuật" badge="Tự động 24/7" />}
      />
    ),
  },
  {
    theme: "hs-emerald",
    kicker: "GUMBALLZ MARKETPLACE • MỞ GIAN HÀNG TỰ DO",
    title: <>Đăng bán tài nguyên số, thu tiền<br /><em>tự động 24/7</em></>,
    desc: <>Tạo gian hàng miễn phí, tải sẵn kho key hoặc link tải. Hệ thống tự động giao hàng cho khách và cộng doanh thu trực tiếp vào ví của bạn.</>,
    ctaPrimary: { label: "Mở gian hàng", href: "/my-shop" },
    ctaSecondary: { label: "Xem cửa hàng", href: "/store" },
    points: ["Mở gian hàng miễn phí", "Giao hàng tự động", "Nhận tiền về ví"],
    art: (
      <HxArt
        steps={[
          { icon: <img src="/icons/hero/clipboard.svg" width="34" height="34" decoding="async" alt="" />, title: "Đăng sản phẩm", from: "Đang tạo gian hàng", to: "Đã đăng bán", href: "/my-shop" },
          { icon: <img src="/icons/hero/money-bag.svg" width="34" height="34" decoding="async" alt="" />, title: "Khách thanh toán", from: "Đang chờ thanh toán", to: "Đã nhận tiền về ví", href: "/my-shop" },
          { icon: <img src="/icons/hero/wrapped-gift.svg" width="34" height="34" decoding="async" alt="" />, title: "Giao hàng tự động", from: "Đang xuất tài nguyên", to: "Bàn giao trong 0.5s", href: "/history" },
        ]}
        core={<GaugeCore href="/my-shop" id="gzStoreGauge3" rate={<>24<small>/7</small></>} label="Thu tiền tự động" tagTop="Doanh thu" tagMain="về ví" tagBottom="tự động" badge="Tự động 24/7" />}
      />
    ),
  },
];

const selectClass = "h-11 w-full cursor-pointer rounded-xl border border-border-strong bg-surface px-3.5 text-base text-foreground outline-none transition-shadow placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm";
const cardClass = "rounded-2xl bg-surface shadow-[var(--elevation-card)] ring-1 ring-[var(--card-ring)]";
const viewToggleClass = "grid size-10 cursor-pointer place-items-center rounded-xl outline-none transition-colors";

export default function StoreCatalog() {
  const lang = useLang();
  const router = useRouter(); const params = useSearchParams();
  const category = (filters.some(x => x.id === params.get("category")) ? params.get("category") : "all") as Category;
  const [products, setProducts] = useState<Product[]>([]); const [loading, setLoading] = useState(true); const [loadError, setLoadError] = useState(false);
  const [search, setSearch] = useState(params.get("q") || ""); const [busy, setBusy] = useState(""); const [notice, setNotice] = useState(""); const [checkoutProduct, setCheckoutProduct] = useState<Product | null>(null); const [walletBalance, setWalletBalance] = useState(0); const [voucherCode, setVoucherCode] = useState(""); const [purchased, setPurchased] = useState<string[]>([]); const [purchasedTransactions, setPurchasedTransactions] = useState<Record<string, string>>({}); const [acceptedTerms, setAcceptedTerms] = useState(false); const [purchaseSuccess, setPurchaseSuccess] = useState<null | { transactionId: string; amount: number; category: Product["category"] }>(null);
  const [sort, setSort] = useState<SortId>("featured"); const [view, setView] = useState<ViewMode>("grid"); const [page, setPage] = useState(1);
  const checkoutHandled = useRef("");
  useEffect(() => { let active = true; fetch("/api/products", { cache: "no-store" }).then(r => r.json()).then(d => { if (active && d.success) setProducts((d.data || []).filter((p: Product) => (p.category as string) !== "game_account")); else if (active) setLoadError(true); }).catch(() => { if (active) setLoadError(true); }).finally(() => { if (active) setLoading(false) }); return () => { active = false } }, []);
  useEffect(() => { setSearch(params.get("q") || "") }, [params]);
  useEffect(() => { setPage(1) }, [search, category, sort]);
  const shown = useMemo(() => {
    const filtered = products.filter(p => (category === "all" || p.category === category) && `${p.title} ${p.description} ${(p.tags || []).join(" ")}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")));
    const sorted = [...filtered];
    if (sort === "bestseller") sorted.sort((a, b) => (b.sales_count || 0) - (a.sales_count || 0));
    else if (sort === "price_low") sorted.sort((a, b) => finalPrice(a) - finalPrice(b));
    else if (sort === "price_high") sorted.sort((a, b) => finalPrice(b) - finalPrice(a));
    else if (sort === "newest") sorted.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
    else sorted.sort((a, b) => (b.is_featured ? 1 : 0) - (a.is_featured ? 1 : 0) || (b.sales_count || 0) - (a.sales_count || 0));
    return sorted;
  }, [products, category, search, sort]);
  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = shown.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const filtersActive = search.trim() !== "" || category !== "all";
  function searchSubmit(e: FormEvent) { e.preventDefault(); const next = new URLSearchParams(); if (category !== "all") next.set("category", category); if (search.trim()) next.set("q", search.trim()); router.replace(`/store${next.size ? `?${next}` : ""}`, { scroll: false }) }
  function categoryChange(value: Category) { const next = new URLSearchParams(); if (value !== "all") next.set("category", value); if (search.trim()) next.set("q", search.trim()); router.replace(`/store${next.size ? `?${next}` : ""}`, { scroll: false }) }
  function clearFilters() { setSearch(""); router.replace("/store", { scroll: false }) }
  const checkout = useCallback(async (p: Product, paymentMethod: "wallet" | "banking") => {
    setNotice(""); setBusy(p.id);
    try {
      const { data: sessionData } = await supabase.auth.getSession(); if (!sessionData.session) { router.push(`/login?next=${encodeURIComponent(`/store?checkout=${p.id}`)}`); return }
      const response = await fetch("/api/products/checkout", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${sessionData.session.access_token}` }, body: JSON.stringify({ productId: p.id, paymentMethod, voucherCode }) }); const order = await response.json();
      if (!response.ok || !order.success) { setNotice(order.error || t(lang, "store.checkoutFail")); return }
      setCheckoutProduct(null);
      if (order.paidWithWallet) { if (order.category === "key") { const check = await fetch(`/api/check-transaction?id=${encodeURIComponent(order.id)}`, { headers: { Authorization: `Bearer ${sessionData.session.access_token}` }, cache: "no-store" }); const issued = await check.json(); if (issued.success && issued.key) { router.push(`/keys/claim?key=${encodeURIComponent(issued.key)}`); return } } setPurchased((prev) => (prev.includes(p.id) ? prev : [...prev, p.id])); setPurchasedTransactions((prev) => ({ ...prev, [p.id]: order.id })); setPurchaseSuccess({ transactionId: order.id, amount: typeof order.amount === "number" ? order.amount : 0, category: order.category || p.category }); return }
      if (order.free) { if (order.category === "key") { const check = await fetch(`/api/check-transaction?id=${encodeURIComponent(order.id)}`, { headers: { Authorization: `Bearer ${sessionData.session.access_token}` }, cache: "no-store" }); const issued = await check.json(); if (issued.success && issued.key) { router.push(`/keys/claim?key=${encodeURIComponent(issued.key)}`); return } } setPurchased((prev) => (prev.includes(p.id) ? prev : [...prev, p.id])); setPurchasedTransactions((prev) => ({ ...prev, [p.id]: order.id })); setPurchaseSuccess({ transactionId: order.id, amount: typeof order.amount === "number" ? order.amount : 0, category: order.category || p.category }); return }
      const expiry = Math.floor(Date.now() / 1000) + 600; router.push(`/payment?amount=${order.amount}&content=${encodeURIComponent(order.content)}&method=Banking&expiry=${expiry}&txId=${order.id}`);
    } catch { setNotice(t(lang, "store.serverNoReply")) } finally { setBusy("") }
  }, [lang, router, voucherCode]);
  useEffect(() => { let active = true; void (async () => { const { data } = await supabase.auth.getSession(); if (!data.session) return; const r = await fetch("/api/products/purchased", { headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: "no-store" }); const d = await r.json(); if (active && d.success) { setPurchased(d.ids || []); setPurchasedTransactions(d.downloads || {}) } })(); return () => { active = false } }, []);
  async function downloadPurchasedByTx(transactionId: string) {
    setNotice("");
    try { const { data: sessionData } = await supabase.auth.getSession(); const response = await fetch(`/api/product-download?transactionId=${encodeURIComponent(transactionId)}`, { headers: { Authorization: `Bearer ${sessionData.session?.access_token || ""}` }, cache: "no-store" }); const result = await response.json(); if (result.success && result.url) window.location.assign(result.url); else setNotice(result.error || t(lang, "wallet.errDownload")); } catch { setNotice(t(lang, "wallet.errDownload")); }
  }
  async function downloadPurchased(productId: string) {
    const transactionId = purchasedTransactions[productId];
    if (!transactionId) { setNotice(t(lang, "store.noTx")); return }
    setNotice(""); setBusy(`download:${productId}`);
    try { const { data } = await supabase.auth.getSession(); if (!data.session) { router.push(`/login?next=${encodeURIComponent("/store")}`); return } const response = await fetch(`/api/product-download?transactionId=${encodeURIComponent(transactionId)}`, { headers: { Authorization: `Bearer ${data.session.access_token}` }, cache: "no-store" }); const result = await response.json(); if (!response.ok || !result.success || !result.url) { setNotice(result.error || t(lang, "store.downloadFail")); return } window.location.assign(result.url) } catch { setNotice(t(lang, "store.serverNoReply")) } finally { setBusy("") }
  }
  const buy = useCallback(async (p: Product) => {
    setNotice("");
    if (p.category === "coiz") { router.push("/store/coiz"); return }
    // Kể cả sản phẩm miễn phí cũng mở hộp thoại thanh toán để tick checkbox
    // xác nhận mua rồi mới checkout — không checkout thẳng nữa.
    setAcceptedTerms(false);
    setBusy(p.id);
    try {
      const { data: sessionData } = await supabase.auth.getSession(); if (!sessionData.session) { router.push(`/login?next=${encodeURIComponent(`/store?checkout=${p.id}`)}`); return }
      const response = await fetch("/api/wallet", { headers: { Authorization: `Bearer ${sessionData.session.access_token}` }, cache: "no-store" }); const wallet = await response.json();
      if (!response.ok || !wallet.success) { setNotice(wallet.error || t(lang, "store.walletFail")); return }
      setWalletBalance(Number(wallet.balance) || 0); setCheckoutProduct(p);
    } catch { setNotice(t(lang, "store.walletFail")) } finally { setBusy("") }
  }, [checkout, lang, router]);
  useEffect(() => { const checkoutId = params.get("checkout"); if (!loading && checkoutId && checkoutHandled.current !== checkoutId) { const product = products.find(item => item.id === checkoutId); if (product) { checkoutHandled.current = checkoutId; router.replace(`/store?category=${product.category}`, { scroll: false }); void buy(product) } } }, [buy, loading, params, products, router]);

  function stockText(p: Product) {
    const inStock = p.stock_count === null || p.stock_count > 0;
    if (!inStock) return t(lang, "store.outOfStock");
    if (p.stock_count !== null && p.stock_count < 100) return tf(lang, "store.stockLeft", { n: p.stock_count, s: p.sales_count || 0 });
    return tf(lang, "store.inStockSold", { s: p.sales_count || 0 });
  }
  function badgeOf(p: Product) {
    if (p.discount_percent > 0) return `-${p.discount_percent}%`;
    if (p.is_featured) return "HOT";
    return null;
  }
  function actionButton(p: Product, className: string) {
    const alreadyBought = p.category === "tool" && purchased.includes(p.id);
    const inStock = p.stock_count === null || p.stock_count > 0;
    if (p.category === "coiz") return <Link href="/store/coiz" className={`neo-button-secondary hub-btn-sm ${className}`}><span>{t(lang, "store.topUpNow")}</span><ArrowUpRight size={14} aria-hidden="true" /></Link>;
    if (alreadyBought) return <button type="button" onClick={() => void downloadPurchased(p.id)} disabled={busy === `download:${p.id}`} className={`neo-button hub-btn-sm ${className}`}>{busy === `download:${p.id}` ? <><LoaderCircle className="animate-spin" size={14} /> {t(lang, "store.downloading")}</> : <>{t(lang, "store.download")} <Download size={14} /></>}</button>;
    return <button type="button" onClick={() => void buy(p)} disabled={!inStock || busy === p.id} className={`neo-button-secondary hub-btn-sm ${className}`}>{busy === p.id ? <><LoaderCircle className="animate-spin" size={14} /> {t(lang, "store.creatingOrder")}</> : <><ShoppingBag size={14} aria-hidden="true" /><span>{p.price_vnd === 0 ? t(lang, "store.getNow") : t(lang, "store.buyNow")}</span></>}</button>;
  }

  return (
    <main className="min-h-screen bg-[var(--background)] px-5 pb-20 pt-6 md:px-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <HeroCarousel slides={STORE_SLIDES} label={t(lang, "store.heroLabel")} />
        <RecentSales />

        <section aria-label={t(lang, "store.searchFilterLabel")} className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 md:flex-row">
            <form onSubmit={searchSubmit} role="search" className="relative block min-w-0 flex-1">
              <label htmlFor="store-search" className="sr-only">{t(lang, "store.searchSr")}</label>
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input id="store-search" name="q" type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder={t(lang, "store.searchPh")} className="h-11 w-full rounded-xl border border-border-strong bg-surface pl-10 pr-3 text-base text-foreground outline-none transition-shadow placeholder:text-muted focus:border-focus focus:ring-2 focus:ring-focus md:h-10 md:text-sm" />
            </form>
            <div className="md:w-56">
              <select aria-label={t(lang, "store.catLabel")} value={category} onChange={e => categoryChange(e.target.value as Category)} className={selectClass}>
                {filters.map(item => <option key={item.id} value={item.id} className="bg-popover text-foreground">{filterLabel(lang, item.id)}</option>)}
              </select>
            </div>
            <Link href="/my-shop" className="neo-button-secondary h-11 shrink-0 md:h-10"><Plus size={16} aria-hidden="true" />{t(lang, "store.sellProduct")}</Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="min-w-0 flex-1 text-sm text-muted" aria-live="polite">
              {loading ? <span className="block h-4 w-28 animate-pulse rounded-lg bg-skeleton" /> : <span className="tabular-nums">{tf(lang, "store.productsCount", { n: shown.length })}</span>}
            </p>
            <div className="w-36 sm:w-44">
              <select aria-label={t(lang, "store.sortLabel")} value={sort} onChange={e => setSort(e.target.value as SortId)} className={selectClass}>
                {sortOptions.map(item => <option key={item.id} value={item.id} className="bg-popover text-foreground">{sortLabel(lang, item.id)}</option>)}
              </select>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button type="button" onClick={() => setView("grid")} aria-pressed={view === "grid"} aria-label={t(lang, "store.viewGrid")} title={t(lang, "store.viewGrid")} className={`${viewToggleClass} ${view === "grid" ? "bg-secondary text-foreground" : "text-muted hover:bg-item-hover hover:text-foreground"}`}><LayoutGrid size={16} aria-hidden="true" /></button>
              <button type="button" onClick={() => setView("list")} aria-pressed={view === "list"} aria-label={t(lang, "store.viewList")} title={t(lang, "store.viewList")} className={`${viewToggleClass} ${view === "list" ? "bg-secondary text-foreground" : "text-muted hover:bg-item-hover hover:text-foreground"}`}><List size={16} aria-hidden="true" /></button>
            </div>
            <Link href="/docs" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-foreground hover:underline"><CircleHelp size={16} /> {t(lang, "store.buyGuide")}</Link>
          </div>
        </section>

        {notice && <p role="status" aria-live="polite" className={`${cardClass} flex flex-wrap items-center gap-3 p-4 text-sm text-muted sm:p-5`}>{notice}</p>}

        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" role="status" aria-label={t(lang, "store.loading")}>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className={`${cardClass} overflow-hidden`}>
                <div className="aspect-[16/10] animate-pulse bg-skeleton" />
                <div className="p-4">
                  <div className="h-5 w-24 animate-pulse rounded-lg bg-skeleton" />
                  <div className="mt-2 h-4 w-full animate-pulse rounded-lg bg-skeleton" />
                  <div className="mt-4 h-3 w-2/3 animate-pulse rounded-lg bg-skeleton" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError && products.length === 0 ? (
          <div className={`${cardClass} flex flex-wrap items-center gap-3 p-4 sm:p-5`}>
            <p className="min-w-0 flex-1 text-sm text-muted">{t(lang, "store.loadError")}</p>
            <button type="button" onClick={() => window.location.reload()} className="neo-button-secondary"><RotateCcw size={16} aria-hidden="true" />{t(lang, "store.retry")}</button>
          </div>
        ) : pageItems.length === 0 ? (
          <div className={`${cardClass} flex flex-col items-center gap-2 p-10 text-center`}>
            <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted"><PackageSearch size={24} aria-hidden="true" /></span>
            <h2 className="mt-2 text-lg font-semibold text-foreground">{t(lang, "store.noResults")}</h2>
            <p className="text-sm text-muted">{t(lang, "store.noResultsHint")}</p>
            {filtersActive && <button type="button" onClick={clearFilters} className="neo-button-secondary mt-3">{t(lang, "store.clearFilters")}</button>}
          </div>
        ) : view === "grid" ? (
          <div className="stagger grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {pageItems.map((p, index) => {
              const inStock = p.stock_count === null || p.stock_count > 0;
              const badge = badgeOf(p);
              const Icon = p.category === "tool" ? Box : p.category === "key" ? KeyRound : WalletCards;
              return (
                <article key={p.id} className={`${cardClass} group relative flex min-w-0 flex-col overflow-hidden transition-shadow duration-300 hover:shadow-[var(--elevation-card-hover)]`}>
                  <div className="relative aspect-[16/10] overflow-hidden bg-secondary">
                    {p.cover_image_url ? <img src={p.cover_image_url} alt="" width={480} height={300} loading={currentPage === 1 && index < 4 ? "eager" : "lazy"} className="absolute inset-0 size-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transform-none" /> : <span className="absolute inset-0 grid place-items-center text-muted"><Icon size={24} aria-hidden="true" /></span>}
                    {badge && <span className="absolute left-2 top-2 inline-flex h-6 max-w-[calc(100%-1rem)] items-center truncate rounded-lg bg-surface px-2 text-xs font-medium text-foreground shadow-[var(--elevation-card)]">{badge}</span>}
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-base font-semibold tabular-nums text-foreground">{money(finalPrice(p), lang)}</span>
                      {p.discount_percent > 0 && <del className="shrink-0 text-xs font-medium tabular-nums text-muted">{money(p.price_vnd, lang)}</del>}
                    </div>
                    <h3 className="mt-1 line-clamp-2 min-h-10 text-sm text-foreground [text-wrap:pretty]">
                      <Link href={`/store/${p.slug}`} className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:underline focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus">{p.title}</Link>
                    </h3>
                    <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                      <span className="inline-flex min-w-0 flex-1 items-center gap-1 truncate"><Store size={14} className="shrink-0" aria-hidden="true" /><span className="truncate">GumballZ Hub · {categoryLabel[p.category]}</span></span>
                      <span className={`shrink-0 tabular-nums ${inStock ? "" : "font-medium text-danger"}`}>{stockText(p)}</span>
                    </div>
                    <div className="relative z-10 mt-3 flex items-center gap-2 text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1"><Eye size={13} aria-hidden="true" />{tf(lang, "store.views", { n: (p.view_count || 0).toLocaleString("vi-VN") })}</span>
                      {p.category === "key" && p.key_duration_days && <span>· {tf(lang, "store.duration", { n: p.key_duration_days })}</span>}
                      {p.demo_url && <a href={p.demo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">{t(lang, "store.viewDemo")} <ExternalLink size={12} aria-hidden="true" /></a>}
                    </div>
                    <div className="relative z-10 mt-3">{actionButton(p, "w-full")}</div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <ul className={`${cardClass} divide-y divide-border`}>
            {pageItems.map(p => {
              const inStock = p.stock_count === null || p.stock_count > 0;
              const badge = badgeOf(p);
              const Icon = p.category === "tool" ? Box : p.category === "key" ? KeyRound : WalletCards;
              return (
                <li key={p.id} className="relative flex flex-col gap-3 p-4 transition-colors hover:bg-surface-hover sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="relative block h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-secondary">
                      {p.cover_image_url ? <img src={p.cover_image_url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /> : <span className="absolute inset-0 grid place-items-center text-muted"><Icon size={20} aria-hidden="true" /></span>}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-medium text-foreground">
                        <Link href={`/store/${p.slug}`} className="outline-none after:absolute after:inset-0 focus-visible:underline focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus">{p.title}</Link>
                      </h3>
                      <p className="truncate text-sm text-muted">{p.description}</p>
                      <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                        {badge && <span className="inline-flex h-5 shrink-0 items-center rounded-lg bg-neutral-bg px-1.5 text-xs font-medium text-neutral">{badge}</span>}
                        <span className="shrink-0">{categoryLabel[p.category]}</span>
                        <span className="inline-flex min-w-0 items-center gap-1 truncate"><Store size={14} className="shrink-0" aria-hidden="true" /><span className="truncate">GumballZ Hub</span></span>
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                    <div className="min-w-0 sm:text-right">
                      <div className="flex items-baseline gap-2 text-base font-semibold tabular-nums text-foreground sm:justify-end">
                        {p.discount_percent > 0 && <del className="text-xs font-medium text-muted">{money(p.price_vnd, lang)}</del>}
                        {money(finalPrice(p), lang)}
                      </div>
                      <div className={`text-xs tabular-nums ${inStock ? "text-muted" : "font-medium text-danger"}`}>{stockText(p)}</div>
                    </div>
                    <div className="relative z-10">{actionButton(p, "")}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {!loading && !loadError && shown.length > 0 && (
          <nav aria-label={t(lang, "store.pagination")} className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-sm tabular-nums text-muted">{tf(lang, "store.showing", { a: (currentPage - 1) * PAGE_SIZE + 1, b: Math.min(currentPage * PAGE_SIZE, shown.length), n: shown.length })}</p>
            <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5">
              <button type="button" onClick={() => setPage(Math.max(1, currentPage - 1))} disabled={currentPage <= 1} className="neo-button-secondary hub-btn-sm"><ChevronLeft size={14} aria-hidden="true" /><span>{t(lang, "store.prevPage")}</span></button>
              {Array.from({ length: pageCount }, (_, i) => i + 1).map(n => (
                <button key={n} type="button" onClick={() => setPage(n)} aria-current={currentPage === n ? "page" : undefined} className={`grid size-8 cursor-pointer place-items-center rounded-lg text-xs font-medium tabular-nums outline-none transition-colors ${currentPage === n ? "bg-secondary text-foreground" : "text-muted hover:bg-item-hover hover:text-foreground"}`}>{n}</button>
              ))}
              <button type="button" onClick={() => setPage(Math.min(pageCount, currentPage + 1))} disabled={currentPage >= pageCount} className="neo-button-secondary hub-btn-sm"><span>{t(lang, "store.nextPage")}</span><ChevronRight size={14} aria-hidden="true" /></button>
            </div>
          </nav>
        )}
      </div>

      {checkoutProduct && (
        <Portal><div className="fixed inset-0 z-[100] grid place-items-center bg-black/55 p-4" role="dialog" aria-modal="true" aria-labelledby="wallet-checkout-title">
          <section className="w-full max-w-md rounded-2xl border border-border-strong bg-surface p-6 shadow-[var(--elevation-popover)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-primary">{t(lang, "store.checkoutTitle")}</p>
                <h2 id="wallet-checkout-title" className="mt-1 text-xl font-semibold text-foreground">{finalPrice(checkoutProduct) === 0 ? t(lang, "store.getFree") : t(lang, "store.checkoutMethod")}</h2>
              </div>
              <button type="button" onClick={() => setCheckoutProduct(null)} aria-label={t(lang, "store.close")} className="rounded-lg p-2 text-muted hover:bg-surface-hover"><X size={19} /></button>
            </div>
            <p className="mt-4 text-sm font-medium text-foreground">{checkoutProduct.title} · {money(finalPrice(checkoutProduct), lang)}</p>
            {finalPrice(checkoutProduct) > 0 && <label className="mt-3 block text-sm font-medium text-foreground">Voucher code<input value={voucherCode} onChange={e => setVoucherCode(e.target.value.toUpperCase())} maxLength={32} className="neo-field mt-1 w-full" placeholder="Enter a code" /></label>}
            {finalPrice(checkoutProduct) > 0 && <p className="mt-3 rounded-xl bg-background p-3 text-sm font-medium text-foreground">{tf(lang, "store.walletBalance", { amount: currency(walletBalance) })}</p>}
            {walletBalance < finalPrice(checkoutProduct) && <p className="mt-2 text-sm font-medium text-danger">{tf(lang, "store.walletShort", { amount: money(finalPrice(checkoutProduct) - walletBalance, lang) })}</p>}
            <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm font-medium text-foreground"><input type="checkbox" checked={acceptedTerms} onChange={e => setAcceptedTerms(e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-[var(--primary)]" /><span>{t(lang, "purchase.agreeTerms")} <Link href="/terms" target="_blank" className="font-bold text-primary underline">{t(lang, "purchase.termsLink")}</Link>{t(lang, "purchase.agreeTermsPost")}</span></label>
            {notice && <p role="status" className="mt-3 rounded-xl bg-background p-3 text-sm text-muted">{notice}</p>}
            {finalPrice(checkoutProduct) > 0 && <button type="button" onClick={() => void checkout(checkoutProduct, "wallet")} disabled={busy === checkoutProduct.id || !acceptedTerms} className="neo-button mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50">{t(lang, "store.payWallet")}</button>}
            {finalPrice(checkoutProduct) === 0 ? (
              <button type="button" onClick={() => void checkout(checkoutProduct, "banking")} disabled={busy === checkoutProduct.id || !acceptedTerms} className="neo-button mt-5 w-full disabled:cursor-not-allowed disabled:opacity-50">{t(lang, "store.getFree")}</button>
            ) : (
              <button type="button" onClick={() => void checkout(checkoutProduct, "banking")} disabled={busy === checkoutProduct.id || !acceptedTerms} className="neo-button-secondary mt-3 w-full">{t(lang, "store.payBank")}</button>
            )}
            <button type="button" onClick={() => setCheckoutProduct(null)} disabled={busy === checkoutProduct.id} className="mt-4 w-full text-sm font-medium text-muted underline">{t(lang, "store.later")}</button>
          </section>
        </div></Portal>
      )}
      {purchaseSuccess && <PurchaseSuccessDialog open={!!purchaseSuccess} onClose={() => setPurchaseSuccess(null)} amount={purchaseSuccess.amount} download={purchaseSuccess.category === "tool" ? { label: t(lang, "purchase.downloadNow"), onDownload: () => void downloadPurchasedByTx(purchaseSuccess.transactionId) } : null} />}
    </main>
  );
}
